import {
    listProducts,
    createProduct,
    patchProduct,
} from "../services/productService.js";
import {
    productCreateSchema,
    productPatchSchema,
    productQuerySchema,
    positiveId,
} from "../validators/productValidator.js";
export async function getProducts(req, res) {
    res.json(await listProducts(productQuerySchema.parse(req.query)));
}
export async function postProduct(req, res) {
    res
    .status(201)
    .json(await createProduct(productCreateSchema.parse(req.body)));
}
export async function updateProduct(req, res) {
    const id = positiveId.parse(req.params.id);
    res.json(await patchProduct(id, productPatchSchema.parse(req.body)));
}
