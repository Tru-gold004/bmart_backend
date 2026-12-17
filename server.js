import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import db from "./config/database.js";

import authRoutes from "./routes/authRoutes.js";
import shopRoutes from "./routes/shopRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from './routes/cartRoutes.js';

dotenv.config();

const app = express();

app.use(helmet());

const allowedOrigins = [
  "https://bmart-frontend.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);


app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/auth", shopRoutes);
app.use("/api/auth", productRoutes);
app.use('/api/auth/cart', cartRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to B-Mart Backend API",
    version: "1.0.0",
  });
});

// ======================================
// HEALTH CHECK - TIDB CONNECTION
// ======================================

app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        NOW() AS current_time,
        DATABASE() AS database_name
    `);

    res.status(200).json({
      success: true,
      message: "B-Mart API and database connected successfully",
      status: "OK",
      database: rows[0].database_name,
      databaseTime: rows[0].current_time,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database connection error:", error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Unable to connect to database",
    });
  }
});

// ======================================
// 404 ROUTE
// ======================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ======================================
// GLOBAL ERROR HANDLER
// ======================================

app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(err.status || 500).json({
    success: false,
    message: "Internal server error",
  });
});

// ======================================
// START SERVER
// ======================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`Server: http://localhost:${PORT}`);
});
