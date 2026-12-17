
import db from '../config/database.js';
import cloudinary from '../config/cloudinary.js';
import { Readable } from 'stream';

// CREATE PRODUCT
export const createProduct = async (req, res) => {
  try {
    const {
      name,
      category,
      description,
      price,
      stock,
      available,
    } = req.body;

    const sellerId = req.user.id;

    // VALIDATE REQUIRED FIELDS
    if (!name?.trim() || !category || price === undefined || stock === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, price and stock are required.',
      });
    }

    const numPrice = Number(price);
    const numStock = Number(stock);

    if (
      !Number.isFinite(numPrice) ||
      numPrice < 0 ||
      !Number.isInteger(numStock) ||
      numStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid price or stock value.',
      });
    }

    let imageUrl = null;

    // UPLOAD IMAGE TO CLOUDINARY
    if (req.file) {
      imageUrl = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'bmart/products',
            resource_type: 'image',
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result.secure_url);
          }
        );

        Readable.from(req.file.buffer).pipe(uploadStream);
      });
    }

    // SAVE PRODUCT TO TIDB
    const [result] = await db.query(
      `INSERT INTO products
      (seller_id, name, category, description, price, stock, available, image)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sellerId,
        name.trim(),
        category,
        description || null,
        numPrice,
        numStock,
        available === undefined ? true : available === 'true' || available === true,
        imageUrl,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Product uploaded successfully.',
      product: {
        id: result.insertId,
        seller_id: sellerId,
        name: name.trim(),
        category,
        description: description || '',
        price: numPrice,
        stock: numStock,
        available: available === undefined ? true : available === 'true' || available === true,
        image: imageUrl,
      },
    });

  } catch (error) {
    console.error('Create product error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to upload product.',
    });
  }
};





// GET ALL PRODUCTS BELONGING TO LOGGED-IN SELLER
export const getProducts = async (req, res) => {
  try {
    const sellerId = req.user.id;

    const [products] = await db.query(
      `SELECT * FROM products
       WHERE seller_id = ?
       ORDER BY created_at DESC`,
      [sellerId]
    );

    res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    console.error('Get products error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch products.',
    });
  }
};

// GET ONE PRODUCT
export const getProduct = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { id } = req.params;

    const [products] = await db.query(
      `SELECT * FROM products
       WHERE id = ? AND seller_id = ?
       LIMIT 1`,
      [id, sellerId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    res.status(200).json({
      success: true,
      product: products[0],
    });
  } catch (error) {
    console.error('Get product error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch product.',
    });
  }
};

// UPDATE PRODUCT
export const updateProduct = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { id } = req.params;

    const {
      name,
      category,
      description,
      price,
      stock,
      available,
    } = req.body;

    const [existing] = await db.query(
      `SELECT * FROM products
       WHERE id = ? AND seller_id = ?
       LIMIT 1`,
      [id, sellerId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    if (
      !name?.trim() ||
      !category ||
      price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, price and stock are required.',
      });
    }

    const numPrice = Number(price);
    const numStock = Number(stock);

    if (
      !Number.isFinite(numPrice) ||
      numPrice < 0 ||
      !Number.isInteger(numStock) ||
      numStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid price or stock value.',
      });
    }

    let imageUrl = existing[0].image;

    // UPLOAD NEW IMAGE IF SELECTED
    if (req.file) {
      imageUrl = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'bmart/products',
            resource_type: 'image',
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result.secure_url);
          }
        );

        Readable.from(req.file.buffer).pipe(stream);
      });
    }

    const isAvailable =
      available === undefined
        ? existing[0].available
        : available === 'true' || available === true;

    await db.query(
      `UPDATE products SET
        name = ?,
        category = ?,
        description = ?,
        price = ?,
        stock = ?,
        available = ?,
        image = ?
       WHERE id = ? AND seller_id = ?`,
      [
        name.trim(),
        category,
        description || null,
        numPrice,
        numStock,
        isAvailable,
        imageUrl,
        id,
        sellerId,
      ]
    );

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
    });

  } catch (error) {
    console.error('Update product error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to update product.',
    });
  }
};

// DELETE PRODUCT
export const deleteProduct = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { id } = req.params;

    const [products] = await db.query(
      `SELECT * FROM products
       WHERE id = ? AND seller_id = ?
       LIMIT 1`,
      [id, sellerId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    await db.query(
      `DELETE FROM products
       WHERE id = ? AND seller_id = ?`,
      [id, sellerId]
    );

    // REMOVE IMAGE FROM CLOUDINARY
    if (products[0].image) {
      try {
        const imageUrl = products[0].image;
        const uploadPart = imageUrl.split('/upload/')[1];

        if (uploadPart) {
          const publicId = uploadPart
            .replace(/^v\d+\//, '')
            .replace(/\.[^/.]+$/, '');

          await cloudinary.uploader.destroy(publicId);
        }
      } catch (imageError) {
        console.error(
          'Cloudinary image deletion error:',
          imageError.message
        );
      }
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });

  } catch (error) {
    console.error('Delete product error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to delete product.',
    });
  }
};

// TOGGLE PRODUCT AVAILABILITY
export const toggleProductAvailability = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { id } = req.params;

    const [products] = await db.query(
      `SELECT available FROM products
       WHERE id = ? AND seller_id = ?
       LIMIT 1`,
      [id, sellerId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const newAvailability = !Boolean(products[0].available);

    await db.query(
      `UPDATE products
       SET available = ?
       WHERE id = ? AND seller_id = ?`,
      [newAvailability, id, sellerId]
    );

    res.status(200).json({
      success: true,
      message: 'Product availability updated.',
      available: newAvailability,
    });

  } catch (error) {
    console.error('Toggle availability error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to update product availability.',
    });
  }
};



// GET ALL PUBLIC MARKETPLACE PRODUCTS
// Optional category filter: ?category=Home%20Decor

export const getMarketplaceProducts = async (req, res) => {
  try {
    const { category } = req.query;

    let sql = `
      SELECT
        id,
        seller_id,
        name,
        category,
        description,
        price,
        stock,
        available,
        image,
        created_at
      FROM products
      WHERE available = 1
      AND stock > 0
    `;

    const params = [];

    if (category && category.trim()) {
      sql += ` AND category = ?`;
      params.push(category.trim());
    }

    sql += ` ORDER BY created_at DESC`;

    const [products] = await db.query(sql, params);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error('Get marketplace products error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch marketplace products.',
    });
  }
};
