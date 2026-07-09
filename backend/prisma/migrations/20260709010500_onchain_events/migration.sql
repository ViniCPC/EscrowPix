-- Store detected Solana program events idempotently.
CREATE TABLE "OnchainEvent" (
    "id" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "slot" BIGINT NOT NULL,
    "payload" JSONB NOT NULL,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OnchainEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OnchainEvent_signature_eventType_key" ON "OnchainEvent"("signature", "eventType");
CREATE INDEX "OnchainEvent_contractId_idx" ON "OnchainEvent"("contractId");
CREATE INDEX "OnchainEvent_processedAt_idx" ON "OnchainEvent"("processedAt");
