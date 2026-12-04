// const express = require("express");
// const cors = require("cors");
// require("dotenv").config();

// const app = express();

// // Middleware
// app.use(cors({
//     origin: "http://localhost:5173"
// }));
// app.use(express.json());

// // Home route
// app.get("/", (req, res) => {
//     res.json({
//         message: "Welcome to BizIntel AI"
//     });
// });

// // Health check API
// app.get("/api/health", (req, res) => {
//     res.json({
//         success: true,
//         message: "Backend is working"
//     });
// });

// // Server
// const PORT = process.env.PORT || 5000;

// app.listen(PORT, () => {
//     console.log(`Server running on port ${PORT}`);
// });

const express = require("express");
const cors = require("cors");

require("dotenv").config();
const cookieParser = require("cookie-parser");

const agentRoutes = require("./routes/agentRoutes");
const aiRoutes = require("./routes/aiRoutes");
const authRoutes = require("./routes/authRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const authMiddleware = require("./middleware/authMiddleware");

const pool = require("./config/db");

const app = express();

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
}

const frontendURL =
    process.env.FRONTEND_URL || "http://localhost:5173";

app.use(cors({
    origin: frontendURL,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Reject browser requests from untrusted origins
app.use((req, res, next) => {
    if (
        ["POST", "PUT", "PATCH", "DELETE"].includes(req.method)
    ) {
        const origin = req.get("origin");

        if (origin && origin !== frontendURL) {
            return res.status(403).json({
                message: "Origin not allowed"
            });
        }
    }

    next();
});

app.use("/api/auth", authRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/agent", agentRoutes);

// Home API
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to BizIntel AI"
    });
});

// Health check API
app.get("/api/health",(req, res) => {
    res.json({
        success: true,
        message: "Backend is working"
    });
});

// Database connection check
app.get("/api/db-test", authMiddleware,async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            success: true,
            message: "Database connected",
            time: result.rows[0].now
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Get all customers
app.get("/api/customers", authMiddleware,async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM customers ORDER BY id"
        );

        res.json(result.rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch customers"
        });
    }
});

// Get all products
app.get("/api/products",authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM products ORDER BY id"
        );

        res.json(result.rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch products"
        });
    }
});

// Get all sales
app.get("/api/sales",authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT sales.id,
                   customers.name AS customer_name,
                   products.name AS product_name,
                   sales.quantity,
                   sales.total_amount,
                   sales.sale_date
            FROM sales
            JOIN customers
            ON sales.customer_id = customers.id
            JOIN products
            ON sales.product_id = products.id
            ORDER BY sales.id
        `);

        res.json(result.rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch sales"
        });
    }
});

// Dashboard statistics
app.get("/api/dashboard",authMiddleware, async (req, res) => {
    try {
        const revenue = await pool.query(
            "SELECT COALESCE(SUM(total_amount), 0) AS total FROM sales"
        );

        const customers = await pool.query(
            "SELECT COUNT(*) AS total FROM customers"
        );

        const products = await pool.query(
            "SELECT COUNT(*) AS total FROM products"
        );

        const sales = await pool.query(
            "SELECT COUNT(*) AS total FROM sales"
        );

        res.json({
            totalRevenue: Number(revenue.rows[0].total),
            totalCustomers: Number(customers.rows[0].total),
            totalProducts: Number(products.rows[0].total),
            totalSales: Number(sales.rows[0].total)
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch dashboard data"
        });
    }
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});