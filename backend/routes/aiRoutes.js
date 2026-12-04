const express = require("express");
const axios = require("axios");
const pool = require("../config/db");

const authMiddleware = require(
    "../middleware/authMiddleware"
);

const router = express.Router();

router.use(authMiddleware);

const ai = axios.create({
    baseURL: process.env.AI_SERVICE_URL,
    timeout: 30000,
    proxy: false
});

// GET requests
const getReport = (path) => {

    return async (req, res) => {

        try {

            const response = await ai.get(path, {
                params: req.query
            });

            res.json(response.data);

        } catch (error) {

            console.error(error.message);

            res.status(502).json({
                message: "AI service failed"
            });
        }
    };
};

// POST requests
const predict = (path) => {

    return async (req, res) => {

        try {

            const response = await ai.post(
                path,
                req.body
            );

            res.json(response.data);

        } catch (error) {

            console.error(error.message);

            if (error.response?.status === 422) {

                return res.status(422).json(
                    error.response.data
                );
            }

            res.status(502).json({
                message: "Prediction failed"
            });
        }
    };
};

// Health API
router.get(
    "/health",
    getReport("/health")
);

// Customer Segmentation
router.get(
    "/segmentation",
    getReport("/reports/segmentation")
);

// Customer Reports
router.get(
    "/customers",
    getReport("/reports/customers")
);

// Churn Prediction
router.get(
    "/churn",
    getReport("/reports/churn")
);

// Sales Forecasting
router.get(
    "/forecast",
    getReport("/reports/forecast")
);

// Anomaly Detection
router.get(
    "/anomalies",
    getReport("/reports/anomalies")
);

// ML Prediction APIs
router.post(
    "/predict/segmentation",
    predict("/predict/segmentation")
);

router.post(
    "/predict/churn",
    predict("/predict/churn")
);

router.post(
    "/predict/anomaly",
    predict("/predict/anomaly")
);
router.post("/dataset-analysis", async (req, res) => {

    try {

        const userId = req.user.id;

        const result = await pool.query(`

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

        if (result.rows.length === 0) {

            return res.status(400).json({

                message:
                    "Please upload a CSV dataset first"

            });

        }

        const response = await ai.post(

            "/analyze/dataset",

            {

                transactions: result.rows

            },

            {

                timeout: 120000

            }

        );

        res.json(response.data);

    } catch (error) {

        console.error(
            "Dataset Analysis Error:",
            error.message
        );

        res.status(502).json({

            message:
                "Dataset AI analysis failed"

        });

    }

});

module.exports = router;