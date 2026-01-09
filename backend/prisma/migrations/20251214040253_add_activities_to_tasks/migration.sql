-- AlterTable
ALTER TABLE "activities" ADD COLUMN     "taskId" TEXT;

-- CreateIndex
CREATE INDEX "activities_taskId_idx" ON "activities"("taskId");

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
