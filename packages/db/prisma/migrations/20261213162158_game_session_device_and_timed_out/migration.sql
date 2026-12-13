-- AlterEnum
ALTER TYPE "GameSessionEndReason" ADD VALUE 'TIMED_OUT';

-- AlterTable
ALTER TABLE "SessionGame" ADD COLUMN     "deviceId" TEXT;

-- CreateIndex
CREATE INDEX "SessionGame_deviceId_endedAt_idx" ON "SessionGame"("deviceId", "endedAt");
