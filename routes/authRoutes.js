
import express from 'express';
import {
  register,
  login
} from '../controllers/authController.js';

const router = express.Router();

// Register buyer or seller
router.post('/register', register);

// Login buyer or seller
router.post('/login', login);

export default router;
