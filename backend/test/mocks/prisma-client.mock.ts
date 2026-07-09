export const ContractStatus = {
  AWAITING_DEPOSIT: 'AWAITING_DEPOSIT',
  CREATED: 'CREATED',
  FUNDED: 'FUNDED',
  APPROVED: 'APPROVED',
  PAID: 'PAID',
  COMPLETED: 'COMPLETED',
  DISPUTED: 'DISPUTED',
  REFUNDED: 'REFUNDED',
} as const;

export const TransactionType = {
  CONTRACT_CREATED: 'CONTRACT_CREATED',
  DEPOSIT_CONFIRMED: 'DEPOSIT_CONFIRMED',
  RELEASE_APPROVED: 'RELEASE_APPROVED',
  USDC_TO_BRL_CONVERSION: 'USDC_TO_BRL_CONVERSION',
  PIX_PAYOUT_CREATED: 'PIX_PAYOUT_CREATED',
  PIX_PAYOUT_PAID: 'PIX_PAYOUT_PAID',
  WEBHOOK_SENT: 'WEBHOOK_SENT',
  DEPOSIT: 'DEPOSIT',
  CONVERSION: 'CONVERSION',
  PAYOUT: 'PAYOUT',
  REFUND: 'REFUND',
} as const;

export const TransactionStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export const AccountType = {
  ASSET: 'ASSET',
  LIABILITY: 'LIABILITY',
  CLIENT: 'CLIENT',
  ESCROW: 'ESCROW',
  FREELANCER: 'FREELANCER',
  PLATFORM: 'PLATFORM',
} as const;

export const EntryDirection = {
  DEBIT: 'DEBIT',
  CREDIT: 'CREDIT',
} as const;

class PrismaClientKnownRequestError extends Error {
  code: string;

  constructor(message: string, options: { code: string }) {
    super(message);
    this.code = options.code;
  }
}

export const Prisma = {
  PrismaClientKnownRequestError,
};

export class PrismaClient {
  constructor(..._args: unknown[]) {}

  contract = {
    create: async () => null,
    findMany: async () => [],
    findUnique: async () => null,
    findFirst: async () => null,
    update: async () => null,
  };

  transaction = {
    findUnique: async () => null,
    findUniqueOrThrow: async () => null,
    create: async () => null,
  };

  account = {
    upsert: async () => null,
  };

  ledgerEntry = {
    create: async () => null,
  };

  webhookReceived = {
    create: async () => null,
    findMany: async () => [],
  };

  onchainEvent = {
    create: async () => null,
    findUnique: async () => null,
    update: async () => null,
  };

  async $transaction(callback: (tx: this) => unknown) {
    return callback(this);
  }

  async $disconnect() {}
}
