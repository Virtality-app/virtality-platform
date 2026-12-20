-- CreateTable
CREATE TABLE "GameGuide" (
    "slot" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "GameGuide_pkey" PRIMARY KEY ("slot")
);
