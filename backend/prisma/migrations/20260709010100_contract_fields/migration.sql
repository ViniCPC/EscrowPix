-- Replace the old wallet-only contractor shape with the sprint contract fields.
ALTER TABLE "Contract"
  ADD COLUMN "contractorName" TEXT NOT NULL DEFAULT 'Unknown contractor',
  ADD COLUMN "freelancerName" TEXT NOT NULL DEFAULT 'Unknown freelancer';

UPDATE "Contract"
SET "status" = 'AWAITING_DEPOSIT'
WHERE "status" = 'CREATED';

ALTER TABLE "Contract"
  ALTER COLUMN "contractorName" DROP DEFAULT,
  ALTER COLUMN "freelancerName" DROP DEFAULT,
  ALTER COLUMN "status" SET DEFAULT 'AWAITING_DEPOSIT';

DROP INDEX IF EXISTS "Contract_clientWallet_idx";
ALTER TABLE "Contract" DROP COLUMN IF EXISTS "clientWallet";

CREATE INDEX IF NOT EXISTS "Contract_contractorName_idx" ON "Contract"("contractorName");
