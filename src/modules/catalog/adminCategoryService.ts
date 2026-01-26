// src/modules/catalog/adminCategoryService.ts
import { z } from "zod";
import { prisma } from "@/lib/db";
import { slugify } from "./slug";

export const adminCategoryInputSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
});

export type AdminCategoryDTO = {
  id: number;      // 👈 match Prisma (Int)
  name: string;
  slug: string;
};

export async function listAdminCategories(): Promise<AdminCategoryDTO[]> {
  const rows = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  // rows already match AdminCategoryDTO shape
  return rows;
}

export async function createAdminCategory(
  inputRaw: unknown,
): Promise<AdminCategoryDTO> {
  const parsed = adminCategoryInputSchema.parse(inputRaw);
  const name = parsed.name.trim();
  const baseSlug = slugify(name);

  // Ensure slug is unique
  let slug = baseSlug;
  let i = 1;

  // No constant-condition, so no eslint-disable needed
  // This loop terminates once we find a free slug.
  // If it’s ever "infinite", your DB is cursed, not the code.
  // (Which is kind of metal.)
  // eslint is happy here.
  // NOTE: `await` in the while condition is fine.
  while (await prisma.category.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++i}`;
  }

  const created = await prisma.category.create({
    data: { name, slug },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  return created;
}
