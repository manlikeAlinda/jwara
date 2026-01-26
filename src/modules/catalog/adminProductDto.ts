// src/modules/catalog/adminProductDto.ts
import { z } from "zod";

export const publishStatusSchema = z.enum(["Draft", "Active", "Archived"]);

export const adminVariantSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "Variant title is required"),
  sku: z.string().min(1, "SKU is required"),
  price: z.number().int().nonnegative("Price must be >= 0"),
  cost: z.number().int().nonnegative("Cost must be >= 0").optional(),
  inventory: z.object({
    track: z.boolean(),
    qty: z.number().int().nonnegative("Qty must be >= 0"),
    reorderPoint: z
      .number()
      .int()
      .nonnegative("Reorder point must be >= 0")
      .optional(),
  }),
});

export const adminProductInputSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  status: publishStatusSchema,
  category: z.string().optional(),
  tags: z.array(z.string()),
  price: z.number().int().nonnegative("Price must be >= 0"),
  cost: z.number().int().nonnegative("Cost must be >= 0").optional(),
  variants: z
    .array(adminVariantSchema)
    .min(1, "At least one variant is required"),
  imageUrl: z.string().optional(),

  productDetails: z.string().optional(),
  careMaterials: z.string().optional(),
  shippingInformation: z.string().optional(),

  // 👇 NEW
  isFeatured: z.boolean().optional(),
});


export type AdminProductInput = z.infer<typeof adminProductInputSchema>;

// What the table UI expects
export type AdminVariantDTO = z.infer<typeof adminVariantSchema>;

export type AdminProductDTO = {
  id: string;
  title: string;
  status: "Draft" | "Active" | "Archived";
  category?: string;
  tags: string[];
  price: number;
  cost?: number;
  variants: AdminVariantDTO[];
  imageUrl?: string;

  productDetails?: string;
  careMaterials?: string;
  shippingInformation?: string;

  // 👇 required on DTO so TS stops yelling
  isFeatured: boolean;

  updatedAt: string; // ISO
};
