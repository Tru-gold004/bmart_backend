
import express from 'express';

import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  getCartCount,
  clearCart
} from '../controllers/cartController.js';

import {
  verifyToken,
  buyerOnly
} from '../middleware/authMiddleware.js';

const router = express.Router();

// All cart routes require buyer authentication
router.use(verifyToken, buyerOnly);

// GET BUYER CART
router.get('/', getCart);

// ADD PRODUCT TO CART
router.post('/add', addToCart);

// GET CART COUNT
router.get('/count', getCartCount);

// UPDATE CART ITEM QUANTITY
router.put('/item/:itemId', updateCartItem);

// REMOVE CART ITEM
router.delete('/item/:itemId', removeCartItem);

// CLEAR ENTIRE CART
router.delete('/clear', clearCart);

export default router;
