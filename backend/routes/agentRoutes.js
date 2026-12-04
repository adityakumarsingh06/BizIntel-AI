const express = require("express");
const axios = require("axios");

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

const ai = axios.create({
    baseURL: process.env.AI_SERVICE_URL,
    timeout: 60000,
    proxy: false
});

router.post("/chat", async (req, res) => {

    try {

        const { question } = req.body;

        if (
            typeof question !== "string" ||
            !question.trim() ||
            question.length > 1000
        ) {
            return res.status(400).json({
                message: "Enter a valid question"
            });
        }

        const userId = req.user.id;

        // Business summary
        const summary = await pool.query(`
            SELECT
                COALESCE(SUM(total_amount), 0)
                    AS total_revenue,

                COUNT(DISTINCT customer_id)
                    AS total_customers,

                COUNT(DISTINCT stock_code)
                    AS total_products,

                COUNT(DISTINCT invoice_no)
                    AS total_orders,

                COUNT(*) AS total_transactions

            FROM retail_transactions

            WHERE user_id = $1

        `, [userId]);

        // Monthly revenue
        const monthly = await pool.query(`
            SELECT
                TO_CHAR(invoice_date, 'YYYY-MM')
                    AS month,

                SUM(total_amount) AS revenue

            FROM retail_transactions

            WHERE user_id = $1

            GROUP BY 1
            ORDER BY 1

        `, [userId]);

        // Top products
        const products = await pool.query(`
            SELECT
                stock_code,
                MAX(description) AS product,
                SUM(total_amount) AS revenue

            FROM retail_transactions

            WHERE user_id = $1

            GROUP BY stock_code
            ORDER BY revenue DESC
            LIMIT 5

        `, [userId]);

        const businessData = {
            ...summary.rows[0],
            monthly_revenue: monthly.rows,
            top_products: products.rows
        };
        const transactions = await pool.query(`

    SELECT
        invoice_no,
        customer_id,
        quantity,
        unit_price,
        invoice_date::text AS invoice_date

    FROM retail_transactions

    WHERE user_id = $1

    ORDER BY invoice_date DESC, id DESC

    LIMIT 50000

`, [userId]);

        // Send data to LangGraph
        const response = await ai.post(
            "/agent/chat",
            {
                question: question.trim(),

                business_data:
                    Number(businessData.total_transactions) > 0
                    ? businessData
                    : {},
                transactions: transactions.rows
            },
            {
                timeout: 150000
            }
        );

        res.json(response.data);

    } catch (error) {

        console.error(
            "Agent Error:",
            error.message
        );

        res.status(502).json({
            message: "AI assistant failed to respond"
        });
    }
});

module.exports = router;