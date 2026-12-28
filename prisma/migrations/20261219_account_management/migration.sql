ALTER TABLE "User"
ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'TRY',
ADD COLUMN "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "theme" TEXT NOT NULL DEFAULT 'light',
ADD COLUMN "textSize" TEXT NOT NULL DEFAULT 'normal',
ADD COLUMN "highContrast" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "TotpBackupCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TotpBackupCode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PendingLogin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PendingLogin_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TotpBackupCode_userId_codeHash_key"
ON "TotpBackupCode"("userId", "codeHash");

CREATE INDEX "TotpBackupCode_userId_usedAt_idx"
ON "TotpBackupCode"("userId", "usedAt");

CREATE UNIQUE INDEX "PendingLogin_tokenHash_key"
ON "PendingLogin"("tokenHash");

CREATE INDEX "PendingLogin_expiresAt_idx"
ON "PendingLogin"("expiresAt");

CREATE INDEX "PendingLogin_userId_createdAt_idx"
ON "PendingLogin"("userId", "createdAt");

ALTER TABLE "TotpBackupCode"
ADD CONSTRAINT "TotpBackupCode_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PendingLogin"
ADD CONSTRAINT "PendingLogin_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
