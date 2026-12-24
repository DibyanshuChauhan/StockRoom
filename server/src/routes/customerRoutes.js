import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getCustomers } from "../controllers/customerController.js";

const router = Router();

router.get("/", asyncHandler(getCustomers));
export default router;
