/*
  Warnings:

  - You are about to drop the column `defaultAllowConsecutive` on the `Subject` table. All the data in the column will be lost.
  - You are about to drop the column `defaultMaxConsecutive` on the `Subject` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Subject" DROP COLUMN "defaultAllowConsecutive",
DROP COLUMN "defaultMaxConsecutive";
