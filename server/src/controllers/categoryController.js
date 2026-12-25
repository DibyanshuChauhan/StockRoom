import { listCategories } from "../services/categoryService.js";

export async function getCategories(_req, res) {
  res.json(await listCategories());
}
