import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Connection, PublicKey } from '@solana/web3.js';
import { Prisma } from 'generated/prisma/client';
import { PrismaService } from '../prisma/prisma.server';
import { OnchainEventQueueService } from './onchain-event-queue.service';
import { ParsedOnchainEvent } from './solana.types';

const ESCROWPIX_LOG_PREFIX = 'ESCROWPIX_EVENT';

@Injectable()
export class SolanaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SolanaService.name);
  private readonly connection: Connection;
  private readonly programId: PublicKey | null;
  private poller?: NodeJS.Timeout;
  private isPolling = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly onchainEventQueueService: OnchainEventQueueService,
  ) {
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL ?? 'http://127.0.0.1:8899',
      'confirmed',
    );
    this.programId = this.getProgramId();
  }

  onModuleInit() {
    if (
      process.env.NODE_ENV === 'test' ||
      process.env.SOLANA_POLLING_ENABLED !== 'true' ||
      !this.programId
    ) {
      return;
    }

    void this.pollOnce();
    this.poller = setInterval(
      () => void this.pollOnce(),
      Number(process.env.SOLANA_POLL_INTERVAL_MS ?? 5000),
    );
  }

  onModuleDestroy() {
    if (this.poller) {
      clearInterval(this.poller);
    }
  }

  async pollOnce() {
    if (this.isPolling || !this.programId) {
      return;
    }

    this.isPolling = true;

    try {
      const limit = Number(process.env.SOLANA_POLL_SIGNATURE_LIMIT ?? 25);
      const signatures = await this.connection.getSignaturesForAddress(
        this.programId,
        {
          limit: Number.isFinite(limit) ? limit : 25,
        },
        'confirmed',
      );

      for (const signatureInfo of signatures.reverse()) {
        const transaction = await this.connection.getTransaction(
          signatureInfo.signature,
          {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0,
          },
        );

        const events = this.parseEscrowPixEvents(
          signatureInfo.signature,
          BigInt(signatureInfo.slot),
          transaction?.meta?.logMessages ?? [],
        );

        for (const event of events) {
          await this.persistAndQueueEvent(event);
        }
      }
    } catch (error) {
      this.logger.warn(
        `Solana polling failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      this.isPolling = false;
    }
  }

  parseEscrowPixEvents(signature: string, slot: bigint, logs: string[]) {
    const events: ParsedOnchainEvent[] = [];

    for (const log of logs) {
      const event = this.parseEscrowPixLog(signature, slot, log);

      if (event) {
        events.push(event);
      }
    }

    return events;
  }

  private async persistAndQueueEvent(event: ParsedOnchainEvent) {
    try {
      const onchainEvent = await this.prisma.onchainEvent.create({
        data: {
          signature: event.signature,
          programId: event.programId,
          eventType: event.eventType,
          contractId: event.contractId,
          slot: event.slot,
          payload: event.payload,
        },
      });

      await this.onchainEventQueueService.addProcessOnchainEventJob(
        onchainEvent.id,
      );
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        return;
      }

      throw error;
    }
  }

  private parseEscrowPixLog(
    signature: string,
    slot: bigint,
    rawLog: string,
  ): ParsedOnchainEvent | null {
    const log = rawLog.replace(/^Program log:\s*/, '').trim();

    if (!log.startsWith(ESCROWPIX_LOG_PREFIX)) {
      return null;
    }

    const fields = this.parseLogFields(log.slice(ESCROWPIX_LOG_PREFIX.length));
    const event = fields.event;

    if (event !== 'deposit' && event !== 'approve') {
      return null;
    }

    if (!fields.contract_id) {
      return null;
    }

    return {
      signature,
      programId: this.programId?.toBase58() ?? this.getProgramIdString(),
      eventType: event,
      contractId: fields.contract_id,
      slot,
      payload: {
        event,
        contractId: fields.contract_id,
        escrow: fields.escrow,
        amount: fields.amount,
      },
    };
  }

  private parseLogFields(input: string) {
    return input
      .trim()
      .split(/\s+/)
      .reduce<Record<string, string>>((fields, pair) => {
        const separatorIndex = pair.indexOf('=');

        if (separatorIndex > 0) {
          fields[pair.slice(0, separatorIndex)] = pair.slice(
            separatorIndex + 1,
          );
        }

        return fields;
      }, {});
  }

  private getProgramId() {
    try {
      return new PublicKey(this.getProgramIdString());
    } catch {
      this.logger.warn('SOLANA_PROGRAM_ID is invalid; polling is disabled');
      return null;
    }
  }

  private getProgramIdString() {
    return (
      process.env.SOLANA_PROGRAM_ID ??
      '3XJhjq1djfduZz5YQ9a2uT81ajZtdUTibzLJSBq81gCs'
    );
  }

  private isUniqueConstraintError(error: unknown) {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
