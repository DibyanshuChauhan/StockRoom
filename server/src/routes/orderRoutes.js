import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    postOrder,
    getOrders,
    getOrderById,
    patchOrderStatus,
} from "../controllers/orderController.js";

const router = Router();

router.get("/", asyncHandler(getOrders));
router.post("/", asyncHandler(postOrder));
router.get("/:id", asyncHandler(getOrderById));
router.patch("/:id/status", asyncHandler(patchOrderStatus));
export default router;
