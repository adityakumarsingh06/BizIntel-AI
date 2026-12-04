const express = require("express");

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

// Overall business summary
router.get("/summary", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                COALESCE(SUM(total_amount), 0) AS total_revenue,
                COUNT(DISTINCT customer_id) AS total_customers,
                COUNT(DISTINCT stock_code) AS total_products,
                COUNT(DISTINCT invoice_no) AS total_orders,
                COUNT(*) AS total_transactions
            FROM retail_transactions
            WHERE user_id = $1
        `, [req.user.id]);

        res.json(result.rows[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Analytics failed"
        });
    }
});

// Monthly revenue
router.get("/monthly-revenue", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                TO_CHAR(invoice_date, 'YYYY-MM') AS month,
                SUM(total_amount) AS revenue
            FROM retail_transactions
            WHERE user_id = $1
            GROUP BY 1
            ORDER BY 1
        `, [req.user.id]);

        res.json(result.rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Monthly revenue failed"
        });
    }
});

// Top 10 products
router.get("/top-products", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                stock_code,
                MAX(description) AS product,
                SUM(quantity) AS quantity,
                SUM(total_amount) AS revenue
            FROM retail_transactions
            WHERE user_id = $1
            GROUP BY stock_code
            ORDER BY revenue DESC
            LIMIT 10
        `, [req.user.id]);

        res.json(result.rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Product analytics failed"
        });
    }
});

// Revenue by country
router.get("/countries", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                country,
                SUM(total_amount) AS revenue
            FROM retail_transactions
            WHERE user_id = $1
            GROUP BY country
            ORDER BY revenue DESC
            LIMIT 10
        `, [req.user.id]);

        res.json(result.rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Country analytics failed"
        });
    }
});

// Top 10 customers
router.get("/top-customers", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                customer_id,
                COUNT(DISTINCT invoice_no) AS orders,
                SUM(total_amount) AS spending
            FROM retail_transactions
            WHERE user_id = $1
            GROUP BY customer_id
            ORDER BY spending DESC
            LIMIT 10
        `, [req.user.id]);

        res.json(result.rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Customer analytics failed"
        });
    }
});

module.exports = router;