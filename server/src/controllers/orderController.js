import {
  createOrder,
  listOrders,
  getOrder,
  changeOrderStatus,
} from "../services/orderService.js";
import {
  orderCreateSchema,
  orderListQuerySchema,
  orderStatusSchema,
} from "../validators/orderValidator.js";
import { positiveId } from "../validators/productValidator.js";
export async function postOrder(req, res) {
  res.status(201).json(await createOrder(orderCreateSchema.parse(req.body)));
}
export async function getOrders(req, res) {
  res.json(await listOrders(orderListQuerySchema.parse(req.query)));
}
export async function getOrderById(req, res) {
  const order = await getOrder(positiveId.parse(req.params.id));
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
}
export async function patchOrderStatus(req, res) {
  res.json(
    await changeOrderStatus(
      positiveId.parse(req.params.id),
      orderStatusSchema.parse(req.body).status,
    ),
  );
}
