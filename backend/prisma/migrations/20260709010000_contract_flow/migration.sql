-- Add the statuses and transaction event needed by the off-chain contract flow.
ALTER TYPE "ContractStatus" ADD VALUE IF NOT EXISTS 'AWAITING_DEPOSIT';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'CONTRACT_CREATED';
