-- CreateEnum
CREATE TYPE "EscalationStatus" AS ENUM ('QUEUED', 'IN_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "MentorshipSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "domain" VARCHAR(64) NOT NULL DEFAULT 'All',
    "messages" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MentorshipSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EscalationTicket" (
    "id" TEXT NOT NULL,
    "ticketCode" VARCHAR(24) NOT NULL,
    "memberUserId" TEXT NOT NULL,
    "sessionId" VARCHAR(128),
    "domain" VARCHAR(64) NOT NULL,
    "assignedLead" VARCHAR(120) NOT NULL,
    "assignedRole" VARCHAR(120) NOT NULL,
    "doubt" TEXT NOT NULL,
    "status" "EscalationStatus" NOT NULL DEFAULT 'QUEUED',
    "moderatorNote" VARCHAR(500),
    "moderatedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EscalationTicket_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MentorshipSession_userId_idx" ON "MentorshipSession"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "EscalationTicket_ticketCode_key" ON "EscalationTicket"("ticketCode");

-- CreateIndex
CREATE INDEX "EscalationTicket_memberUserId_idx" ON "EscalationTicket"("memberUserId");

-- CreateIndex
CREATE INDEX "EscalationTicket_status_idx" ON "EscalationTicket"("status");

-- CreateIndex
CREATE INDEX "EscalationTicket_createdAt_idx" ON "EscalationTicket"("createdAt");

-- AddForeignKey
ALTER TABLE "MentorshipSession" ADD CONSTRAINT "MentorshipSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationTicket" ADD CONSTRAINT "EscalationTicket_memberUserId_fkey" FOREIGN KEY ("memberUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationTicket" ADD CONSTRAINT "EscalationTicket_moderatedByUserId_fkey" FOREIGN KEY ("moderatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
