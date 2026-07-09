import { UnauthorizedException } from '@nestjs/common';
import { WebhookService } from './webhook.service';

describe('WebhookService', () => {
  const createService = () => {
    const prisma = {
      webhookReceived: {
        create: jest.fn(({ data }) => ({
          id: 'webhook-received-1',
          ...data,
        })),
        findMany: jest.fn(),
      },
    };

    return {
      prisma,
      service: new WebhookService(prisma as never),
    };
  };

  it('signs and verifies payloads independent of key order', () => {
    const { service } = createService();
    const timestamp = '1783632000';
    const signature = service.signPayload(
      {
        status: 'PAID',
        amountBrl: 500,
        contractId: 'contract-1',
        event: 'contract.paid',
      },
      timestamp,
    );

    expect(
      service.verifySignature(
        {
          event: 'contract.paid',
          contractId: 'contract-1',
          amountBrl: 500,
          status: 'PAID',
        },
        timestamp,
        signature,
      ),
    ).toBe(true);
  });

  it('rejects invalid signatures', async () => {
    const { service } = createService();

    await expect(
      service.receiveWebhook({
        payload: {
          event: 'contract.paid',
          contractId: 'contract-1',
          amountBrl: 500,
          status: 'PAID',
        },
        timestamp: '1783632000',
        signature: 'sha256=invalid',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('persists validated webhook payloads', async () => {
    const { prisma, service } = createService();
    const payload = {
      event: 'contract.paid',
      contractId: 'contract-1',
      amountBrl: 500,
      status: 'PAID',
    } as const;
    const timestamp = '1783632000';
    const signature = service.signPayload(payload, timestamp);

    const response = await service.receiveWebhook({
      payload,
      timestamp,
      signature,
    });

    expect(prisma.webhookReceived.create).toHaveBeenCalledWith({
      data: {
        event: 'contract.paid',
        contractId: 'contract-1',
        payload,
        signature,
        timestampHeader: timestamp,
      },
    });
    expect(response.id).toBe('webhook-received-1');
  });

  it('lists received webhooks with signature validation status', async () => {
    const { prisma, service } = createService();
    const payload = {
      event: 'contract.paid',
      contractId: 'contract-1',
      amountBrl: 500,
      status: 'PAID',
    } as const;
    const timestamp = '1783632000';
    const signature = service.signPayload(payload, timestamp);
    prisma.webhookReceived.findMany.mockResolvedValue([
      {
        id: 'webhook-received-1',
        event: 'contract.paid',
        contractId: 'contract-1',
        payload,
        signature,
        timestampHeader: timestamp,
        createdAt: new Date('2026-07-09T12:00:00.000Z'),
      },
    ]);

    const response = await service.listReceivedWebhooks({
      contractId: 'contract-1',
    });

    expect(prisma.webhookReceived.findMany).toHaveBeenCalledWith({
      where: {
        contractId: 'contract-1',
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    });
    expect(response).toEqual([
      {
        id: 'webhook-received-1',
        event: 'contract.paid',
        contractId: 'contract-1',
        payload,
        signature,
        timestampHeader: timestamp,
        signatureValid: true,
        createdAt: '2026-07-09T12:00:00.000Z',
      },
    ]);
  });
});
