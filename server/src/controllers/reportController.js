import { getSummary } from "../services/reportService.js";

export async function summary(_req, res) {
    res.json(await getSummary());
}
