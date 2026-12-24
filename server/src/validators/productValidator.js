import { z } from "zod";

const positiveId = z.coerce.number().int().positive();
export const productCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    categoryId: positiveId.nullable().optional(),
    price: z.coerce.number().positive().max(99_999_999.99),
    stock: z.coerce.number().int().nonnegative().default(0),
  })
  .strict();
export const productPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    categoryId: positiveId.nullable().optional(),
    price: z.coerce.number().positive().max(99_999_999.99).optional(),
    stock: z.coerce.number().int().nonnegative().optional(),
  })
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required",
  );
export const productQuerySchema = z
  .object({
    search: z.string().trim().optional(),
    categoryId: positiveId.optional(),
    sortBy: z.enum(["price", "name"]).default("name"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();
export { positiveId };
