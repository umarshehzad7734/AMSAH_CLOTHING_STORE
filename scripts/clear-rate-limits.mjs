/**
 * Development helper: clears every rate-limit window.
 *
 * The QA scripts all run from one machine, so they share an IP bucket and can
 * trip the limiter on repeated runs. Not for production use.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const { count } = await prisma.rateLimit.deleteMany({});
console.log(`Cleared ${count} rate-limit window(s).`);
await prisma.$disconnect();
