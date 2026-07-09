import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Prisma } from 'generated/prisma/client';
import { PrismaService } from '../prisma/prisma.server';
import { ContractPaidWebhookPayload } from './webhooks.types';

const SIGNATURE_HEADER_PREFIX = 'sha256=';

export type WebhookJsonValue =
  | string
  | number
  | boolean
  | null
  | WebhookJsonValue[]
  | { [key: string]: WebhookJsonValue };

export type WebhookJsonObject = Record<string, WebhookJsonValue>;

@Injectable()
export class WebhookService {
  constructor(private readonly prisma: PrismaService) {}

  buildContractPaidPayload(input: {
    contractId: string;
    amountBrl: number;
    status: 'PAID';
  }): ContractPaidWebhookPayload {
    return {
      event: 'contract.paid',
      contractId: input.contractId,
      amountBrl: input.amountBrl,
      status: input.status,
    };
  }

  async sendContractPaidWebhook(payload: ContractPaidWebhookPayload) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = this.signPayload(payload, timestamp);
    const response = await fetch(this.getPartnerUrl(), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-escrowpix-signature': signature,
        'x-escrowpix-timestamp': timestamp,
      },
      body: this.stringifyPayload(payload),
    });

    if (!response.ok) {
      throw new BadRequestException(
        `Webhook partner responded with ${response.status}`,
      );
    }

    return {
      signature,
      timestamp,
      url: this.getPartnerUrl(),
      statusCode: response.status,
    };
  }

  async receiveWebhook(input: {
    payload: WebhookJsonObject;
    signature: string | undefined;
    timestamp: string | undefined;
  }) {
    if (!input.signature || !input.timestamp) {
      throw new UnauthorizedException('Missing webhook signature headers');
    }

    if (!this.verifySignature(input.payload, input.timestamp, input.signature)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    const event =
      typeof input.payload.event === 'string' ? input.payload.event : undefined;

    if (!event) {
      throw new BadRequestException('Webhook event is required');
    }

    const contractId =
      typeof input.payload.contractId === 'string'
        ? input.payload.contractId
        : undefined;

    return this.prisma.webhookReceived.create({
      data: {
        event,
        contractId,
        payload: input.payload as Prisma.InputJsonObject,
        signature: input.signature,
        timestampHeader: input.timestamp,
      },
    });
  }

  async listReceivedWebhooks(input: { contractId?: string }) {
    const events = await this.prisma.webhookReceived.findMany({
      where: input.contractId
        ? {
            contractId: input.contractId,
          }
        : undefined,
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    });

    return events.map((event) => ({
      id: event.id,
      event: event.event,
      contractId: event.contractId,
      payload: event.payload,
      signature: event.signature,
      timestampHeader: event.timestampHeader,
      signatureValid: this.verifySignature(
        event.payload as WebhookJsonValue,
        event.timestampHeader,
        event.signature,
      ),
      createdAt: event.createdAt.toISOString(),
    }));
  }

  signPayload(payload: WebhookJsonValue, timestamp: string) {
    const digest = createHmac('sha256', this.getSecret())
      .update(`${timestamp}.${this.stringifyPayload(payload)}`)
      .digest('hex');

    return `${SIGNATURE_HEADER_PREFIX}${digest}`;
  }

  verifySignature(
    payload: WebhookJsonValue,
    timestamp: string,
    signature: string,
  ) {
    const expectedSignature = this.signPayload(payload, timestamp);
    const expectedBuffer = Buffer.from(expectedSignature);
    const receivedBuffer = Buffer.from(signature);

    return (
      expectedBuffer.length === receivedBuffer.length &&
      timingSafeEqual(expectedBuffer, receivedBuffer)
    );
  }

  private stringifyPayload(payload: WebhookJsonValue) {
    return JSON.stringify(this.sortJson(payload));
  }

  private sortJson(value: WebhookJsonValue): WebhookJsonValue {
    if (Array.isArray(value)) {
      return value.map((item) => this.sortJson(item));
    }

    if (value !== null && typeof value === 'object') {
      return Object.keys(value)
        .sort()
        .reduce<WebhookJsonObject>((sorted, key) => {
          sorted[key] = this.sortJson(value[key]);
          return sorted;
        }, {});
    }

    return value;
  }

  private getSecret() {
    return process.env.WEBHOOK_SECRET ?? 'escrowpix_dev_webhook_secret';
  }

  private getPartnerUrl() {
    return (
      process.env.WEBHOOK_PARTNER_URL ??
      `http://localhost:${process.env.PORT ?? 3000}/webhook-receiver`
    );
  }
}
