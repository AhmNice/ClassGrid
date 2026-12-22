import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { prisma } from "@/lib/prisma.js";
import type { SubjectCatalogueCreate } from "@/model/subject/catalogue/catalouge.interface.js";

export const seedSubjectCatalogue = async (): Promise<void> => {
  const filePath = resolve(
    process.cwd(),
    "src/seeds/data/subject-catalogue.json",
  );

  const fileContent = await readFile(filePath, "utf-8");

  const catalogues = JSON.parse(fileContent) as SubjectCatalogueCreate[];

  const result = await prisma.subjectCatalogue.createMany({
    data: catalogues,
    skipDuplicates: true,
  });

  console.log(`Seeded ${result.count} subject catalogue records.`);
};

seedSubjectCatalogue().catch((error) => {
  console.error("Error seeding subject catalogue:", error);
  process.exit(1);
});
