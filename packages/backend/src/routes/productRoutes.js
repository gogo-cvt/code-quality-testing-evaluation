const express = require('express');

const logger = require('../logger');
const router = express.Router();
const productController = require('../controllers/productController');
const auth = require('../middleware/auth');

router.get('/products', auth, productController.getAllProducts);
router.post('/products', auth, productController.createProduct);
router.get('/products/:id', auth, productController.getProduct);
router.patch('/products/:id/stock', auth, productController.updateStock);

router.use((error, request, res, next) => {
  logger.error('products.route_error', { code: error.code });
  res.status(500).json({ error: 'Something went wrong!' });
});

module.exports = router;
