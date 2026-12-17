import express from 'express';
import {
  saveShop,
  getShop
} from '../controllers/shopController.js';

import {
  verifyToken,
  sellerOnly
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/shop', verifyToken, sellerOnly, getShop);

router.post('/shop', verifyToken, sellerOnly, saveShop);

export default router;