import db from "../config/database.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// REGISTER BUYER OR SELLER
export const register = async (req, res) => {
  try {
    const { name, email, password, role, shopName, category, state } = req.body;

    // Validate common fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields.",
      });
    }

    // Validate role
    if (!["buyer", "seller"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Account type must be buyer or seller.",
      });
    }

    // Validate password
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    // Seller must provide shop name
    if (role === "seller" && !shopName?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Shop name is required.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check if email already exists
    const [existingUsers] = await db.query(
      "SELECT id FROM users WHERE email = ?",
      [cleanEmail],
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered. Please login.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Save registration
    const [result] = await db.query(
      `INSERT INTO users
       (name, email, password, role, shopName, category, state)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        cleanEmail,
        hashedPassword,
        role,
        role === "seller" ? shopName.trim() : null,
        role === "seller" ? category : null,
        role === "seller" ? state : null,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: {
        id: result.insertId,
        name: name.trim(),
        email: cleanEmail,
        role,
        shopName: role === "seller" ? shopName.trim() : null,
        category: role === "seller" ? category : null,
        state: role === "seller" ? state : null,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
};

// LOGIN BUYER OR SELLER
export const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Email, password and account type are required.",
      });
    }

    if (!["buyer", "seller"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account type.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Find account
    const [users] = await db.query(
      `SELECT id, name, email, password, role,
              shopName, category, state
       FROM users
       WHERE email = ?`,
      [cleanEmail],
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email, password or account type.",
      });
    }

    const user = users[0];

    // Check account type
    if (user.role !== role) {
      return res.status(401).json({
        success: false,
        message: "Invalid email, password or account type.",
      });
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email, password or account type.",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        shopName: user.shopName || "",
        category: user.category || "",
        state: user.state || "",
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};
