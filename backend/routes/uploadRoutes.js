const express = require("express");
const multer = require("multer");
const { parse } = require("csv-parse/sync");

const pool = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, file, cb) => {
        if (!file.originalname.toLowerCase().endsWith(".csv")) {
            return cb(new Error("Only CSV files allowed"));
        }
        cb(null, true);
    }
});

router.post(
    "/csv",
    authMiddleware,
    upload.single("file"),
    async (req, res) => {

        let client;

        try {

            if (!req.file) {
                return res.status(400).json({
                    message: "Please select a CSV file"
                });
            }

            const records = parse(req.file.buffer, {
                columns: true,
                skip_empty_lines: true,
                trim: true,
                bom: true
            });

            if (records.length === 0 || records.length > 50000) {
                return res.status(400).json({
                    message: "CSV must contain 1 to 50000 rows"
                });
            }

            const requiredColumns = [
                "InvoiceNo",
                "StockCode",
                "Description",
                "Quantity",
                "InvoiceDate",
                "UnitPrice",
                "CustomerID",
                "Country"
            ];

            if (!requiredColumns.every(
                col => col in records[0]
            )) {
                return res.status(400).json({
                    message: "Invalid CSV columns"
                });
            }

            const validRecords = records.filter(row => {

                const quantity = Number(row.Quantity);
                const price = Number(row.UnitPrice);

                return (
                    row.CustomerID &&
                    row.InvoiceNo &&
                    row.StockCode &&
                    row.Description &&
                    row.Country &&
                    !row.InvoiceNo.startsWith("C") &&
                    row.InvoiceNo.length <= 30 &&
                    row.StockCode.length <= 30 &&
                    row.CustomerID.length <= 30 &&
                    row.Country.length <= 100 &&
                    Number.isInteger(quantity) &&
                    quantity > 0 &&
                    quantity <= 2147483647 &&
                    Number.isFinite(price) &&
                    price >= 0.0001 &&
                    price < 10000000000 &&
                    quantity * price < 100000000000000 &&
                    /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(row.InvoiceDate) &&
                    !Number.isNaN(Date.parse(
                        row.InvoiceDate.replace(" ", "T") + "Z"
                    ))
                );
            });

            if (validRecords.length === 0) {
                return res.status(400).json({
                    message: "No valid records found"
                });
            }

            client = await pool.connect();

            await client.query("BEGIN");

            await client.query(
                "SELECT pg_advisory_xact_lock($1::bigint)",
                [req.user.id]
            );

            await client.query(
                "DELETE FROM retail_transactions WHERE user_id = $1",
                [req.user.id]
            );

            const batchSize = 500;

            for (
                let i = 0;
                i < validRecords.length;
                i += batchSize
            ) {

                const batch = validRecords.slice(
                    i, i + batchSize
                );

                const values = [];

                const placeholders = batch.map((row, index) => {

                    const offset = index * 9;

                    values.push(
                        req.user.id,
                        row.InvoiceNo,
                        row.StockCode,
                        row.Description,
                        Number(row.Quantity),
                        row.InvoiceDate,
                        Number(row.UnitPrice),
                        row.CustomerID,
                        row.Country
                    );

                    return `(
                        $${offset + 1},
                        $${offset + 2},
                        $${offset + 3},
                        $${offset + 4},
                        $${offset + 5},
                        $${offset + 6},
                        $${offset + 7},
                        $${offset + 8},
                        $${offset + 9}
                    )`;
                });

                await client.query(
                    `INSERT INTO retail_transactions (
                        user_id,
                        invoice_no,
                        stock_code,
                        description,
                        quantity,
                        invoice_date,
                        unit_price,
                        customer_id,
                        country
                    )
                    VALUES ${placeholders.join(",")}`,
                    values
                );
            }

            await client.query("COMMIT");

            res.json({
                message: "Dataset uploaded successfully",
                inserted: validRecords.length,
                skipped: records.length - validRecords.length
            });

        } catch (error) {

            if (client) {
                await client.query("ROLLBACK").catch(console.error);
            }

            console.error(error);

            res.status(500).json({
                message: "Dataset upload failed"
            });

        } finally {

            if (client) {
                client.release();
            }
        }
    }
);

router.use((err, req, res, next) => {
    res.status(400).json({
        message: err.message
    });
});

module.exports = router;