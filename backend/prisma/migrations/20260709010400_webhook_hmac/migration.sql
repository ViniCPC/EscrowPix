-- Add the transaction event and storage for validated incoming partner webhooks.
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'WEBHOOK_SENT';

CREATE TABLE "WebhookReceived" (
    "id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "contractId" TEXT,
    "payload" JSONB NOT NULL,
    "signature" TEXT NOT NULL,
    "timestampHeader" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookReceived_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WebhookReceived_event_idx" ON "WebhookReceived"("event");
CREATE INDEX "WebhookReceived_contractId_idx" ON "WebhookReceived"("contractId");
