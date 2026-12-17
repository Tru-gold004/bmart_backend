
import db from '../config/database.js';

// SAVE OR UPDATE SELLER SHOP PROFILE
export const saveShop = async (req, res) => {
  try {
    const { shopName, description, category, state } = req.body;

    if (!shopName || !shopName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Shop name is required.'
      });
    }

    const userId = req.user.id;

    await db.query(
      `INSERT INTO shops
       (user_id, shopName, description, category, state)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         shopName = VALUES(shopName),
         description = VALUES(description),
         category = VALUES(category),
         state = VALUES(state)`,
      [
        userId,
        shopName.trim(),
        description || null,
        category || null,
        state || null
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Shop details saved successfully.'
    });

  } catch (error) {
    console.error('Save shop error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to save shop details.'
    });
  }
};

// GET LOGGED-IN SELLER SHOP PROFILE
export const getShop = async (req, res) => {
  try {
    const [shops] = await db.query(
      'SELECT * FROM shops WHERE user_id = ?',
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      shop: shops[0] || null
    });

  } catch (error) {
    console.error('Get shop error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve shop details.'
    });
  }
};
