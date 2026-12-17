
import express from 'express';

import {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  toggleProductAvailability,
  getMarketplaceProducts,
} from '../controllers/productController.js';

import upload from '../middleware/uploadMiddleware.js';

import {
  verifyToken,
  sellerOnly,
} from '../middleware/authMiddleware.js';

const router = express.Router();

// PUBLIC MARKETPLACE PRODUCTS
router.get('/products/marketplace', getMarketplaceProducts);

// SELLER PRODUCTS
router.get('/products', verifyToken, sellerOnly, getProducts);

router.get('/products/:id', verifyToken, sellerOnly, getProduct);

router.post(
  '/products',
  verifyToken,
  sellerOnly,
  upload.single('image'),
  createProduct
);

router.put(
  '/products/:id',
  verifyToken,
  sellerOnly,
  upload.single('image'),
  updateProduct
);

router.delete('/products/:id', verifyToken, sellerOnly, deleteProduct);

router.patch(
  '/products/:id/availability',
  verifyToken,
  sellerOnly,
  toggleProductAvailability
);

export default router;
