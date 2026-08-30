import path from "node:path";
import { defineConfig } from "prisma/config";
import "dotenv/config";

/**
 * Prisma 7 keeps the database connection URL out of `schema.prisma` so it can
 * never be committed by accident. The CLI (migrate / db push / studio) reads it
 * from here; the application reads it through the pg driver adapter in
 * `src/lib/prisma.ts`.
 */
export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
