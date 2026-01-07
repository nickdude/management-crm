-- AlterTable
ALTER TABLE "users" ADD COLUMN     "preferences" JSONB DEFAULT '{"leadsView":"list","opportunitiesView":"list","tasksView":"list"}';
