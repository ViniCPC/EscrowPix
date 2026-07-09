import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountType,
  ContractStatus,
  EntryDirection,
  TransactionStatus,
  TransactionType,
} from 'generated/prisma/client';
import { ContractsService } from './contracts.service';

const now = new Date('2026-07-09T12:00:00.000Z');
const deadline = new Date('2026-07-20T23:59:59.000Z');

const decimal = (value: string) => ({
  toString: () => value,
});

const buildContract = (overrides = {}) => ({
  id: 'contract-1',
  onChainAddress: null,
  contractorName: 'Empresa X',
  freelancerName: 'Joao Freelancer',
  freelancerWallet: 'wallet_solana_aqui',
  amountUsdc: decimal('100.000000'),
  fxRate: null,
  amountBrl: null,
  status: ContractStatus.AWAITING_DEPOSIT,
  deadline,
  createdAt: now,
  updatedAt: now,
  transactions: [
    {
      id: 'transaction-1',
      idempotencyKey: 'contract-created:test',
      contractId: 'contract-1',
      type: TransactionType.CONTRACT_CREATED,
      status: TransactionStatus.COMPLETED,
      amount: decimal('100.000000'),
      currency: 'USDC',
      metadata: {},
      createdAt: now,
      updatedAt: now,
    },
  ],
  ...overrides,
});

const createService = (
  contractMock: Record<string, jest.Mock>,
  transactionsServiceMock = {
    createTransactionWithLedger: jest.fn(),
  },
  payoutQueueServiceMock = {
    addPayoutJob: jest.fn(),
  },
  fxServiceMock = {
    convertUsdcToBrl: jest.fn().mockReturnValue({
      amountUsdc: '100.000000',
      fxRate: '5.000000',
      amountBrl: '500.00',
    }),
  },
) =>
  new ContractsService(
    { contract: contractMock } as never,
    transactionsServiceMock as never,
    payoutQueueServiceMock as never,
    fxServiceMock as never,
  );

describe('ContractsService', () => {
  it('creates a contract awaiting deposit with a contract-created transaction', async () => {
    const contractMock = {
      create: jest.fn().mockResolvedValue(buildContract()),
    };
    const service = createService(contractMock);

    const response = await service.create({
      contractorName: 'Empresa X',
      freelancerName: 'Joao Freelancer',
      freelancerWallet: 'wallet_solana_aqui',
      amountUsdc: 100,
      deadline,
    });

    expect(contractMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: ContractStatus.AWAITING_DEPOSIT,
          transactions: {
            create: expect.objectContaining({
              type: TransactionType.CONTRACT_CREATED,
              status: TransactionStatus.COMPLETED,
              amount: '100.000000',
              currency: 'USDC',
            }),
          },
        }),
      }),
    );
    expect(response.status).toBe(ContractStatus.AWAITING_DEPOSIT);
    expect(response.transactions).toHaveLength(1);
    expect(response.transactions[0].type).toBe(TransactionType.CONTRACT_CREATED);
  });

  it('lists contracts ordered by newest first', async () => {
    const contractMock = {
      findMany: jest.fn().mockResolvedValue([buildContract()]),
    };
    const service = createService(contractMock);

    const response = await service.list();

    expect(contractMock.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: 'desc' },
      }),
    );
    expect(response).toHaveLength(1);
    expect(response[0].id).toBe('contract-1');
  });

  it('finds a contract by id', async () => {
    const contractMock = {
      findUnique: jest.fn().mockResolvedValue(buildContract()),
    };
    const service = createService(contractMock);

    const response = await service.findById('contract-1');

    expect(contractMock.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'contract-1' },
      }),
    );
    expect(response.id).toBe('contract-1');
  });

  it('approves a contract, converts USDC to BRL, and queues payout', async () => {
    const contractMock = {
      findUnique: jest
        .fn()
        .mockResolvedValueOnce(buildContract({ status: ContractStatus.FUNDED }))
        .mockResolvedValueOnce(
          buildContract({
            status: ContractStatus.APPROVED,
            fxRate: decimal('5.000000'),
            amountBrl: decimal('500.00'),
            transactions: [
              ...buildContract().transactions,
              {
                id: 'transaction-2',
                idempotencyKey: 'approve:contract-1',
                contractId: 'contract-1',
                type: TransactionType.RELEASE_APPROVED,
                status: TransactionStatus.COMPLETED,
                amount: decimal('100.000000'),
                currency: 'USDC',
                metadata: { payout: 'pending' },
                createdAt: now,
                updatedAt: now,
              },
              {
                id: 'transaction-3',
                idempotencyKey: 'conversion:contract-1',
                contractId: 'contract-1',
                type: TransactionType.USDC_TO_BRL_CONVERSION,
                status: TransactionStatus.COMPLETED,
                amount: decimal('500.00'),
                currency: 'BRL',
                metadata: {
                  amountUsdc: '100.000000',
                  fxRate: '5.000000',
                  amountBrl: '500.00',
                  source: 'mock-fixed-rate',
                },
                createdAt: now,
                updatedAt: now,
              },
            ],
          }),
        ),
    };
    const transactionsServiceMock = {
      createTransactionWithLedger: jest.fn().mockResolvedValue(
        buildContract({
          status: ContractStatus.APPROVED,
        }),
      ),
    };
    const payoutQueueServiceMock = {
      addPayoutJob: jest.fn().mockResolvedValue({ id: 'payout:contract-1' }),
    };
    const fxServiceMock = {
      convertUsdcToBrl: jest.fn().mockReturnValue({
        amountUsdc: '100.000000',
        fxRate: '5.000000',
        amountBrl: '500.00',
      }),
    };
    const service = createService(
      contractMock,
      transactionsServiceMock,
      payoutQueueServiceMock,
      fxServiceMock,
    );

    const response = await service.approve('contract-1');

    expect(transactionsServiceMock.createTransactionWithLedger).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'approve:contract-1',
        type: TransactionType.RELEASE_APPROVED,
        ledgerEntries: [],
      }),
    );
    expect(fxServiceMock.convertUsdcToBrl).toHaveBeenCalledWith('100.000000');
    expect(
      transactionsServiceMock.createTransactionWithLedger,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'conversion:contract-1',
        type: TransactionType.USDC_TO_BRL_CONVERSION,
        amount: '500.00',
        currency: 'BRL',
        metadata: {
          amountUsdc: '100.000000',
          fxRate: '5.000000',
          amountBrl: '500.00',
          source: 'mock-fixed-rate',
        },
        ledgerEntries: [],
      }),
    );
    expect(payoutQueueServiceMock.addPayoutJob).toHaveBeenCalledWith(
      'contract-1',
    );
    expect(response.status).toBe(ContractStatus.APPROVED);
    expect(response.fxRate).toBe('5.000000');
    expect(response.amountBrl).toBe('500.00');
  });

  it('simulates a deposit with balanced ledger entries', async () => {
    const previousValue = process.env.ENABLE_MOCK_DEPOSIT;
    process.env.ENABLE_MOCK_DEPOSIT = 'true';
    const depositTransaction = {
      id: 'transaction-2',
      idempotencyKey: 'deposit:contract-1:mock-deposit',
      contractId: 'contract-1',
      type: TransactionType.DEPOSIT_CONFIRMED,
      status: TransactionStatus.COMPLETED,
      amount: decimal('100.000000'),
      currency: 'USDC',
      metadata: { source: 'mock-deposit' },
      createdAt: now,
      updatedAt: now,
      entries: [
        {
          id: 'entry-1',
          transactionId: 'transaction-2',
          accountId: 'account-1',
          direction: EntryDirection.DEBIT,
          amount: decimal('100.000000'),
          currency: 'USDC',
          createdAt: now,
          account: {
            id: 'account-1',
            type: AccountType.ASSET,
            ownerRef: 'USDC_ESCROW',
            currency: 'USDC',
            createdAt: now,
          },
        },
        {
          id: 'entry-2',
          transactionId: 'transaction-2',
          accountId: 'account-2',
          direction: EntryDirection.CREDIT,
          amount: decimal('100.000000'),
          currency: 'USDC',
          createdAt: now,
          account: {
            id: 'account-2',
            type: AccountType.LIABILITY,
            ownerRef: 'CONTRACT_ESCROW',
            currency: 'USDC',
            createdAt: now,
          },
        },
      ],
    };
    const contractMock = {
      findUnique: jest
        .fn()
        .mockResolvedValueOnce(buildContract())
        .mockResolvedValueOnce(
          buildContract({
            status: ContractStatus.FUNDED,
            transactions: [...buildContract().transactions, depositTransaction],
          }),
        ),
    };
    const transactionsServiceMock = {
      createTransactionWithLedger: jest.fn().mockResolvedValue(depositTransaction),
    };
    const service = createService(contractMock, transactionsServiceMock);

    try {
      const response = await service.mockDeposit('contract-1');

      expect(
        transactionsServiceMock.createTransactionWithLedger,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          idempotencyKey: 'deposit:contract-1:mock-deposit',
          type: TransactionType.DEPOSIT_CONFIRMED,
          ledgerEntries: [
            expect.objectContaining({
              account: {
                type: AccountType.ASSET,
                ownerRef: 'USDC_ESCROW',
                currency: 'USDC',
              },
              direction: EntryDirection.DEBIT,
            }),
            expect.objectContaining({
              account: {
                type: AccountType.LIABILITY,
                ownerRef: 'CONTRACT_ESCROW',
                currency: 'USDC',
              },
              direction: EntryDirection.CREDIT,
            }),
          ],
        }),
      );
      expect(response.status).toBe(ContractStatus.FUNDED);
    } finally {
      if (previousValue === undefined) {
        delete process.env.ENABLE_MOCK_DEPOSIT;
      } else {
        process.env.ENABLE_MOCK_DEPOSIT = previousValue;
      }
    }
  });

  it('throws when a contract is not found', async () => {
    const service = createService({
      findUnique: jest.fn().mockResolvedValue(null),
    });

    await expect(service.findById('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects approval inside the transactional guard when not funded', async () => {
    const transactionsServiceMock = {
      createTransactionWithLedger: jest.fn(async (input) =>
        input.onCreate({
          contract: {
            findUnique: jest.fn().mockResolvedValue(
              buildContract({
                status: ContractStatus.COMPLETED,
              }),
            ),
          },
        }),
      ),
    };
    const service = createService(
      {
        findUnique: jest.fn().mockResolvedValue(
          buildContract({
            status: ContractStatus.COMPLETED,
          }),
        ),
      },
      transactionsServiceMock,
    );

    await expect(service.approve('contract-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
