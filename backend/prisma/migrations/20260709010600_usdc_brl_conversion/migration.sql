-- Persist the mock USDC -> BRL conversion used before PIX payout.
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'USDC_TO_BRL_CONVERSION';

ALTER TABLE "Contract"
  ADD COLUMN IF NOT EXISTS "fxRate" DECIMAL(20,6);
