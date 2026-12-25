import { listCustomers } from "../services/customerService.js";

export async function getCustomers(_req, res) {
  res.json(await listCustomers());
}
