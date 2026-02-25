import express from "express";
import multer from "multer";
import { protect, admin } from "../middlewares/authMiddleware.js";
import {
  createProduct,
  getProducts,
  updateProduct,
  deleteProduct
} from "../controllers/productController.js";
import upload from '../utils/multer.js';

// const upload = multer({ dest: "uploads/" });
const router = express.Router();

router.get("/", getProducts);
router.post("/", protect, admin, upload.single("image"), createProduct);
router.put("/:id", protect, admin, upload.single("image"), updateProduct);
router.delete("/:id", protect, admin, deleteProduct);

export default router;