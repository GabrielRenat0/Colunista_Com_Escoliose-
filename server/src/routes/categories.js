const express = require('express');
const router = express.Router();
const { getCategories } = require('../controllers/categoriesController');

// GET /api/categories   - listar categorias (público)
router.get('/', getCategories);

module.exports = router;
