// Removes the sample competitions that the development seed created, together
// with their fixtures, results and standings. Teams are kept, so you can reuse
// real clubs and their logos in your real competition.
//
// It does nothing unless you add --yes. Without it, it only lists what it
// would delete.
//
// Usage:
//   pnpm exec tsx --env-file=.env src/scripts/remove-sample-data.ts
//   pnpm exec tsx --env-file=.env src/scripts/remove-sample-data.ts --yes
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const SAMPLE_SLUGS = [
  "fsl-sample",
  "womens-super-league-sample",
  "womens-cup-sample",
];
const apply = process.argv.includes("--yes");

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL as string,
  }),
});

async function main() {
  const competitions = await prisma.competition.findMany({
    where: { slug: { in: SAMPLE_SLUGS }, season: "Sample season" },
    select: { id: true, slug: true, name: true, _count: { select: { matches: true } } },
  });

  if (competitions.length === 0) {
    console.log("No sample competitions found. Nothing to do.");
    return;
  }

  for (const competition of competitions) {
    console.log(
      `${apply ? "Deleting" : "Would delete"}: ${competition.name} [${competition.slug}] with ${competition._count.matches} matches`,
    );
  }

  if (!apply) {
    console.log("\nThis was a dry run. Add --yes to delete these.");
    return;
  }

  const result = await prisma.competition.deleteMany({
    where: { id: { in: competitions.map((competition) => competition.id) } },
  });
  console.log(`\nDeleted ${result.count} competitions and their matches.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
