-- CreateEnum
CREATE TYPE "GameSessionEndReason" AS ENUM ('STOPPED', 'INTERRUPTED');

-- CreateEnum
CREATE TYPE "GameState" AS ENUM ('Draft', 'Published', 'Unpublished');

-- AlterEnum
ALTER TYPE "PatientSessionKind" ADD VALUE 'GAME';

-- CreateTable
CREATE TABLE "Game" (
    "id" TEXT NOT NULL,
    "gameKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "thumbnailKey" TEXT,
    "needsRoomScan" BOOLEAN NOT NULL DEFAULT false,
    "state" "GameState" NOT NULL DEFAULT 'Draft',
    "firstPublishedAt" TIMESTAMP(6),
    "publishedAt" TIMESTAMP(6),
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "Game_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionGame" (
    "id" TEXT NOT NULL,
    "patientSessionId" TEXT NOT NULL,
    "gameId" TEXT,
    "gameTitle" TEXT NOT NULL,
    "gameKey" TEXT NOT NULL,
    "startedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(6),
    "endReason" "GameSessionEndReason",

    CONSTRAINT "SessionGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameRun" (
    "id" TEXT NOT NULL,
    "sessionGameId" TEXT NOT NULL,
    "runNumber" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "level" INTEGER NOT NULL,
    "bestCombo" INTEGER NOT NULL,
    "cubesPlaced" INTEGER NOT NULL,
    "bombsDefused" INTEGER NOT NULL,
    "bombsExploded" INTEGER NOT NULL,
    "runSec" DOUBLE PRECISION NOT NULL,
    "plankSec" DOUBLE PRECISION NOT NULL,
    "cutShort" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Game_gameKey_key" ON "Game"("gameKey");

-- CreateIndex
CREATE INDEX "Game_state_idx" ON "Game"("state");

-- CreateIndex
CREATE UNIQUE INDEX "SessionGame_patientSessionId_key" ON "SessionGame"("patientSessionId");

-- CreateIndex
CREATE INDEX "SessionGame_gameId_idx" ON "SessionGame"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "GameRun_sessionGameId_runNumber_key" ON "GameRun"("sessionGameId", "runNumber");

-- AddForeignKey
ALTER TABLE "SessionGame" ADD CONSTRAINT "SessionGame_patientSessionId_fkey" FOREIGN KEY ("patientSessionId") REFERENCES "PatientSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionGame" ADD CONSTRAINT "SessionGame_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameRun" ADD CONSTRAINT "GameRun_sessionGameId_fkey" FOREIGN KEY ("sessionGameId") REFERENCES "SessionGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;
