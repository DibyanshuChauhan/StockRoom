import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    getProducts,
    postProduct,
    updateProduct,
} from "../controllers/productController.js";

const router = Router();

router.get("/", asyncHandler(getProducts));
router.post("/", asyncHandler(postProduct));
router.patch("/:id", asyncHandler(updateProduct));
export default router;
