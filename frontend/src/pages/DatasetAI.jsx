import { useState } from "react";

import {
    Brain,
    Users,
    AlertTriangle,
    TrendingDown,
    Database,
    LoaderCircle
} from "lucide-react";

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend,
    Tooltip
} from "recharts";

import api from "../services/api";


const COLORS = [
    "#6366f1",
    "#22c55e",
    "#f59e0b",
    "#ef4444",
    "#0ea5e9"
];


export default function DatasetAI() {

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");


    const analyzeDataset = async () => {

        if (loading) return;

        setLoading(true);
        setError("");
        setData(null);

        try {

            const response = await api.post(
                "/ai/dataset-analysis",
                {},
                {
                    timeout: 130000
                }
            );

            setData(response.data);

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "AI analysis failed. Check backend and Python server."
            );

        } finally {

            setLoading(false);

        }
    };


    const summary = data?.summary || {};


    const stats = [

        {
            name: "Total Customers",
            value: summary.total_customers,
            icon: Users
        },

        {
            name: "Analyzed Customers",
            value: summary.analyzed_customers,
            icon: Brain
        },

        {
            name: "High Risk Customers",
            value: summary.high_risk_customers,
            icon: TrendingDown
        },

        {
            name: "Unusual Transactions",
            value: summary.detected_anomalies,
            icon: AlertTriangle
        }

    ];


    const money = value =>

        Number(value || 0).toLocaleString(
            "en-GB",
            {
                style: "currency",
                currency: "GBP"
            }
        );


    const renderChart = (title, records) => (

        <div className="bg-white border rounded-2xl p-5">

            <h2 className="text-xl font-bold mb-4">
                {title}
            </h2>

            {records?.length ? (

                <ResponsiveContainer
                    width="100%"
                    height={320}
                >

                    <PieChart>

                        <Pie
                            data={records}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={60}
                            outerRadius={105}
                            label
                        >

                            {records.map((item, index) => (

                                <Cell
                                    key={item.name}
                                    fill={
                                        COLORS[
                                            index % COLORS.length
                                        ]
                                    }
                                />

                            ))}

                        </Pie>

                        <Tooltip />
                        <Legend />

                    </PieChart>

                </ResponsiveContainer>

            ) : (

                <p>No customer data available.</p>

            )}

        </div>
    );


    return (

        <div className="space-y-6">

            {/* Header */}

            <div className="flex items-center gap-4">

                <div className="bg-indigo-600 text-white p-4 rounded-2xl">

                    <Database size={32} />

                </div>

                <div>

                    <h1 className="text-3xl font-bold">
                        Dataset AI Analysis
                    </h1>

                    <p className="text-slate-500">
                        AI predictions on your uploaded business data
                    </p>

                </div>

            </div>


            {/* Analyze Button */}

            <div className="bg-white border rounded-2xl p-6">

                <h2 className="text-xl font-bold mb-2">
                    Analyze Your Business
                </h2>

                <p className="text-slate-500 mb-5">
                    Run customer segmentation, churn prediction
                    and anomaly detection on your uploaded dataset.
                </p>

                <button

                    disabled={loading}

                    onClick={analyzeDataset}

                    className="bg-indigo-600 text-white px-6 py-3 rounded-xl flex items-center gap-2 disabled:opacity-50"

                >

                    {loading ? (

                        <>
                            <LoaderCircle
                                className="animate-spin"
                                size={20}
                            />

                            Analyzing Dataset...
                        </>

                    ) : (

                        <>
                            <Brain size={20} />

                            Run AI Analysis
                        </>

                    )}

                </button>

                {error && (

                    <p className="text-red-600 mt-4">
                        {error}
                    </p>

                )}

            </div>


            {data && (

                <>

                    {/* Statistics Cards */}

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

                        {stats.map(item => (

                            <div
                                key={item.name}
                                className="bg-white border rounded-2xl p-5"
                            >

                                <item.icon
                                    size={28}
                                    className="text-indigo-600 mb-3"
                                />

                                <p className="text-sm text-slate-500">
                                    {item.name}
                                </p>

                                <h2 className="text-3xl font-bold mt-2">
                                    {item.value}
                                </h2>

                            </div>

                        ))}

                    </div>


                    {/* Business Summary */}

                    <div className="bg-white border rounded-2xl p-5">

                        <h2 className="text-xl font-bold mb-4">
                            Business Summary
                        </h2>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                            {[
                                [
                                    "Total Revenue",
                                    money(summary.total_revenue)
                                ],

                                [
                                    "Total Transactions",
                                    summary.total_transactions
                                ],

                                [
                                    "Analyzed Transactions",
                                    summary.analyzed_transactions
                                ],

                                [
                                    "Sample Anomaly Rate",
                                    `${summary.anomaly_rate}%`
                                ]

                            ].map(([name, value]) => (

                                <div
                                    key={name}
                                    className="bg-slate-50 rounded-xl p-4"
                                >

                                    <p className="text-sm text-slate-500">
                                        {name}
                                    </p>

                                    <h3 className="text-xl font-bold mt-2">
                                        {value}
                                    </h3>

                                </div>

                            ))}

                        </div>

                        <p className="text-xs text-slate-500 mt-4">

                            Analysis reference date:
                            {" "}{data.reference_date}

                        </p>

                    </div>


                    {/* Charts */}

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                        {renderChart(
                            "Customer Segmentation",
                            data.segments
                        )}

                        {renderChart(
                            "Customer Churn Risk",
                            data.risk_distribution
                        )}

                    </div>


                    {/* Customer Prediction Table */}

                    <div className="bg-white border rounded-2xl p-5">

                        <h2 className="text-xl font-bold mb-5">
                            Customer AI Predictions
                        </h2>

                        <div className="overflow-x-auto">

                            <table className="w-full text-sm text-left">

                                <thead className="bg-slate-100">

                                    <tr>

                                        {[
                                            "Customer ID",
                                            "Recency",
                                            "Frequency",
                                            "Spending",
                                            "Segment",
                                            "Risk Score",
                                            "Risk Level"

                                        ].map(name => (

                                            <th
                                                key={name}
                                                className="p-3"
                                            >
                                                {name}
                                            </th>

                                        ))}

                                    </tr>

                                </thead>

                                <tbody>

                                    {data.customers.slice(0, 30).map(item => (

                                        <tr
                                            key={item.customer_id}
                                            className="border-b"
                                        >

                                            <td className="p-3">
                                                {item.customer_id}
                                            </td>

                                            <td className="p-3">
                                                {item.recency}
                                            </td>

                                            <td className="p-3">
                                                {item.frequency}
                                            </td>

                                            <td className="p-3">
                                                {money(item.monetary)}
                                            </td>

                                            <td className="p-3">
                                                {item.segment}
                                            </td>

                                            <td className="p-3">
                                                {(item.churn_probability * 100).toFixed(2)}%
                                            </td>

                                            <td className="p-3">

                                                <span className={

                                                    item.risk_level.toLowerCase().includes("high")

                                                    ? "text-red-600 font-semibold"

                                                    : "text-slate-700"

                                                }>

                                                    {item.risk_level}

                                                </span>

                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                        <p className="text-xs text-slate-500 mt-3">
                            Showing up to 30 analyzed customers
                            ranked by model risk score.
                        </p>

                    </div>


                    {/* Anomaly Table */}

                    <div className="bg-white border rounded-2xl p-5">

                        <h2 className="text-xl font-bold mb-5">
                            Detected Unusual Transactions
                        </h2>

                        <div className="overflow-x-auto">

                            <table className="w-full text-sm text-left">

                                <thead className="bg-slate-100">

                                    <tr>

                                        {[
                                            "Invoice",
                                            "Quantity",
                                            "Unit Price",
                                            "Amount",
                                            "Error Score"

                                        ].map(name => (

                                            <th
                                                key={name}
                                                className="p-3"
                                            >
                                                {name}
                                            </th>

                                        ))}

                                    </tr>

                                </thead>

                                <tbody>

                                    {data.anomalies.slice(0, 20).map((item, index) => (

                                        <tr
                                            key={index}
                                            className="border-b"
                                        >

                                            <td className="p-3">
                                                {item.invoice_no}
                                            </td>

                                            <td className="p-3">
                                                {item.quantity}
                                            </td>

                                            <td className="p-3">
                                                {money(item.unit_price)}
                                            </td>

                                            <td className="p-3">
                                                {money(item.total_amount)}
                                            </td>

                                            <td className="p-3 text-red-600">
                                                {item.reconstruction_error.toFixed(4)}
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                            {!data.anomalies.length && (

                                <p className="text-slate-500 mt-4">
                                    No anomalies detected in analyzed transactions.
                                </p>

                            )}

                        </div>

                    </div>


                    <p className="text-xs text-slate-500">

                        Models were trained on historical retail data.
                        Analysis covers up to 500 highest-spending
                        customers and 1000 latest transactions.
                        Risk scores are not guaranteed probabilities.
                        Anomalies are not confirmed fraud.

                    </p>

                </>

            )}

        </div>

    );

}