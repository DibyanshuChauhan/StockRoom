import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { summary } from "../controllers/reportController.js";

const router = Router();

router.get("/summary", asyncHandler(summary));
export default router;
