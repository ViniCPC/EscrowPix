-- Add accounting account classes and financial transaction events.
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'ASSET';
ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'LIABILITY';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'DEPOSIT_CONFIRMED';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'RELEASE_APPROVED';
