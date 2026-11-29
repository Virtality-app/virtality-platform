-- CreateEnum
CREATE TYPE "MarketingBlogPostKind" AS ENUM ('post', 'news');

-- AlterTable
ALTER TABLE "MarketingBlogPost" ADD COLUMN     "eventDate" TEXT,
ADD COLUMN     "kind" "MarketingBlogPostKind" NOT NULL DEFAULT 'post',
ADD COLUMN     "location" TEXT;
