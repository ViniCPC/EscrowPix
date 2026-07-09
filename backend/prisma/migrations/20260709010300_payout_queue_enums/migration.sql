-- Add payout lifecycle values used by the async PIX worker.
ALTER TYPE "ContractStatus" ADD VALUE IF NOT EXISTS 'PAID';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'PIX_PAYOUT_CREATED';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'PIX_PAYOUT_PAID';
