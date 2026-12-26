import { z } from "zod";
import { positiveId } from "./productValidator.js";
export const orderCreateSchema = z
  .object({
    customerId: positiveId,
    products: z
      .array(
        z
          .object({
            productId: positiveId,
            quantity: z.coerce.number().int().positive(),
          })
          .strict(),
      )
      .min(1)
      .refine(
        (items) =>
          new Set(items.map((item) => item.productId)).size === items.length,
        "Each product may appear only once",
      ),
  })
  .strict();
export const orderStatusSchema = z
  .object({ status: z.enum(["paid", "cancelled"]) })
  .strict();

export const orderListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();
