
import db from '../config/database.js';

// ==========================================
// GET BUYER CART
// ==========================================
export const getCart = async (req, res) => {
  try {
    const buyerId = req.user.id;

    // FIND BUYER CART
    const [carts] = await db.query(
      `SELECT id FROM carts WHERE buyer_id = ? LIMIT 1`,
      [buyerId]
    );

    if (carts.length === 0) {
      return res.status(200).json({
        success: true,
        cart: [],
        cartCount: 0,
        subtotal: 0,
      });
    }

    const cartId = carts[0].id;

    // FETCH CART PRODUCTS
    const [items] = await db.query(
      `SELECT
        ci.id AS cart_item_id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.category,
        p.description,
        p.price,
        p.stock,
        p.image,
        p.available,
        (ci.quantity * p.price) AS item_total
      FROM cart_items ci
      INNER JOIN products p ON p.id = ci.product_id
      WHERE ci.cart_id = ?
      ORDER BY ci.created_at DESC`,
      [cartId]
    );

    const cartCount = items.reduce(
      (total, item) => total + Number(item.quantity),
      0
    );

    const subtotal = items.reduce(
      (total, item) => total + Number(item.item_total),
      0
    );

    return res.status(200).json({
      success: true,
      cart: items,
      cartCount,
      subtotal,
    });

  } catch (error) {
    console.error('Get cart error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch cart.',
    });
  }
};


// ==========================================
// ADD PRODUCT TO CART
// ==========================================
export const addToCart = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { product_id, quantity = 1 } = req.body;

    const productId = Number(product_id);
    const requestedQuantity = Number(quantity);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(requestedQuantity) ||
      requestedQuantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid product and quantity are required.',
      });
    }

    // CHECK PRODUCT
    const [products] = await db.query(
      `SELECT id, name, stock, available
       FROM products
       WHERE id = ?
       LIMIT 1`,
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const product = products[0];

    const isAvailable =
      product.available === 1 ||
      product.available === true ||
      product.available === '1';

    if (!isAvailable || Number(product.stock) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This product is currently unavailable.',
      });
    }

    // CREATE BUYER CART IF IT DOES NOT EXIST
    await db.query(
      `INSERT INTO carts (buyer_id)
       VALUES (?)
       ON DUPLICATE KEY UPDATE buyer_id = VALUES(buyer_id)`,
      [buyerId]
    );

    const [carts] = await db.query(
      `SELECT id FROM carts WHERE buyer_id = ? LIMIT 1`,
      [buyerId]
    );

    const cartId = carts[0].id;

    // CHECK IF PRODUCT ALREADY EXISTS IN CART
    const [existingItems] = await db.query(
      `SELECT id, quantity
       FROM cart_items
       WHERE cart_id = ? AND product_id = ?
       LIMIT 1`,
      [cartId, productId]
    );

    const currentQuantity = existingItems.length
      ? Number(existingItems[0].quantity)
      : 0;

    const newQuantity = currentQuantity + requestedQuantity;

    if (newQuantity > Number(product.stock)) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} units of this product are available.`,
      });
    }

    if (existingItems.length > 0) {
      await db.query(
        `UPDATE cart_items
         SET quantity = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [newQuantity, existingItems[0].id]
      );
    } else {
      await db.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity)
         VALUES (?, ?, ?)`,
        [cartId, productId, requestedQuantity]
      );
    }

    // GET UPDATED CART COUNT
    const [countResult] = await db.query(
      `SELECT COALESCE(SUM(quantity), 0) AS cartCount
       FROM cart_items
       WHERE cart_id = ?`,
      [cartId]
    );

    return res.status(200).json({
      success: true,
      message: `${product.name} added to cart successfully.`,
      cartCount: Number(countResult[0].cartCount),
    });

  } catch (error) {
    console.error('Add to cart error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to add product to cart.',
    });
  }
};


// ==========================================
// UPDATE CART ITEM QUANTITY
// ==========================================
export const updateCartItem = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const itemId = Number(req.params.itemId);
    const quantity = Number(req.body.quantity);

    if (
      !Number.isSafeInteger(itemId) ||
      itemId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid item ID and quantity are required.',
      });
    }

    const [items] = await db.query(
      `SELECT ci.id, p.stock, p.available
       FROM cart_items ci
       INNER JOIN carts c ON c.id = ci.cart_id
       INNER JOIN products p ON p.id = ci.product_id
       WHERE ci.id = ? AND c.buyer_id = ?
       LIMIT 1`,
      [itemId, buyerId]
    );

    if (items.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found.',
      });
    }

    const item = items[0];

    const isAvailable =
      item.available === 1 ||
      item.available === true ||
      item.available === '1';

    if (!isAvailable || quantity > Number(item.stock)) {
      return res.status(400).json({
        success: false,
        message: 'Requested quantity is not available.',
      });
    }

    await db.query(
      `UPDATE cart_items
       SET quantity = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [quantity, itemId]
    );

    return res.status(200).json({
      success: true,
      message: 'Cart quantity updated successfully.',
    });

  } catch (error) {
    console.error('Update cart error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to update cart item.',
    });
  }
};


// ==========================================
// REMOVE ITEM FROM CART
// ==========================================
export const removeCartItem = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const itemId = Number(req.params.itemId);

    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid cart item ID.',
      });
    }

    const [result] = await db.query(
      `DELETE ci FROM cart_items ci
       INNER JOIN carts c ON c.id = ci.cart_id
       WHERE ci.id = ? AND c.buyer_id = ?`,
      [itemId, buyerId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Product removed from cart.',
    });

  } catch (error) {
    console.error('Remove cart item error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to remove cart item.',
    });
  }
};


// ==========================================
// GET CART COUNT
// ==========================================
export const getCartCount = async (req, res) => {
  try {
    const buyerId = req.user.id;

    const [result] = await db.query(
      `SELECT COALESCE(SUM(ci.quantity), 0) AS cartCount
       FROM carts c
       LEFT JOIN cart_items ci ON ci.cart_id = c.id
       WHERE c.buyer_id = ?`,
      [buyerId]
    );

    return res.status(200).json({
      success: true,
      cartCount: Number(result[0].cartCount),
    });

  } catch (error) {
    console.error('Cart count error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch cart count.',
    });
  }
};


// ==========================================
// CLEAR BUYER CART
// ==========================================
export const clearCart = async (req, res) => {
  try {
    const buyerId = req.user.id;

    await db.query(
      `DELETE ci FROM cart_items ci
       INNER JOIN carts c ON c.id = ci.cart_id
       WHERE c.buyer_id = ?`,
      [buyerId]
    );

    return res.status(200).json({
      success: true,
      message: 'Cart cleared successfully.',
      cartCount: 0,
    });

  } catch (error) {
    console.error('Clear cart error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to clear cart.',
    });
  }
};
