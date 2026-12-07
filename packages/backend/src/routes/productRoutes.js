import express from 'express';

import * as productController from '../controllers/productController.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

router.get('/products', auth, productController.getAllProducts);
router.post('/products', auth, productController.createProduct);
router.get('/products/:id', auth, productController.getProduct);
router.patch('/products/:id/stock', auth, productController.updateStock);

router.use((error, request, res, next) => {
  console.error(error);
  res.status(500).json({ error: 'Something went wrong!' });
});

export { router };
