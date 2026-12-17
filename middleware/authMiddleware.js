
import jwt from 'jsonwebtoken';

export const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const token = authHeader.split(' ')[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = decoded;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired login session.'
    });
  }
};

export const sellerOnly = (req, res, next) => {
  if (req.user.role !== 'seller') {
    return res.status(403).json({
      success: false,
      message: 'Only sellers can manage shop details.'
    });
  }

  next();
};

// BUYER ONLY
export const buyerOnly = (req, res, next) => {
  if (req.user?.role !== 'buyer') {
    return res.status(403).json({
      success: false,
      message: 'Only buyers can access the shopping cart.'
    });
  }

  next();
};
