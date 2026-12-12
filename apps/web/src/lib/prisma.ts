import { PrismaPostgresAdapter } from "@prisma/adapter-ppg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  __msquarePrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const connectionString =
    process.env.DATABASE_URL ?? process.env.DATABASE_URL_POOLED;

  if (!connectionString) {
    throw new Error(
      "Missing DATABASE_URL or DATABASE_URL_POOLED environment variable."
    );
  }

  const adapter = new PrismaPostgresAdapter({ connectionString });
  return new PrismaClient({ adapter });
}

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.__msquarePrisma) {
    globalForPrisma.__msquarePrisma = createPrismaClient();
  }
  return globalForPrisma.__msquarePrisma;
}
