import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getCategories } from "../controllers/categoryController.js";

const router = Router();

router.get("/", asyncHandler(getCategories));
export default router;
