import { useEffect, useState } from "react";

import {
    Brain,
    Users,
    Activity,
    Target
} from "lucide-react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend
} from "recharts";

import api from "../services/api";

const COLORS = [
    "#6366f1",
    "#22c55e",
    "#f59e0b",
    "#ef4444"
];

export default function MLDashboard() {

    const [segments, setSegments] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [metrics, setMetrics] = useState({});

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        fetchData();

    }, []);

    const fetchData = async () => {

        try {

            setLoading(true);
            setError("");

            const [segmentResponse, churnResponse] =
                await Promise.all([

                    api.get("/ai/segmentation"),

                    api.get("/ai/churn?limit=1000")

                ]);

            setSegments(
                segmentResponse.data.segments || []
            );

            setCustomers(
                churnResponse.data.customers || []
            );

            setMetrics(
                churnResponse.data.metrics || {}
            );

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Failed to load ML reports"
            );

        } finally {

            setLoading(false);

        }
    };

    const totalCustomers = segments.reduce(
        (sum, item) =>
            sum + Number(item.Customers || 0),
        0
    );

    const highRisk = customers.filter(
        customer =>
            String(customer.RiskLevel)
                .toLowerCase() === "high risk"
    );

    const riskCounts = customers.reduce(
        (result, customer) => {

            const risk =
                customer.RiskLevel || "Unknown";

            result[risk] =
                (result[risk] || 0) + 1;

            return result;

        }, {}
    );

    const riskData = Object.entries(
        riskCounts
    ).map(([name, value]) => ({
        name,
        value
    }));

    const riskColor = (name) => {

        const risk = name.toLowerCase();

        if (risk.includes("high")) {
            return "#ef4444";
        }

        if (risk.includes("medium")) {
            return "#f59e0b";
        }

        return "#22c55e";
    };

    const percent = (value) => {

        if (value === undefined || value === null) {
            return "N/A";
        }

        return `${(Number(value) * 100).toFixed(2)}%`;
    };

    const stats = [
        {
            title: "Segmented Customers",
            value: totalCustomers,
            icon: Users
        },
        {
            title: "Customer Segments",
            value: segments.length,
            icon: Brain
        },
        {
            title: "Churn Test Accuracy",
            value: percent(metrics.accuracy),
            icon: Target
        },
        {
            title: "High Risk in Loaded Records",
            value: highRisk.length,
            icon: Activity
        }
    ];

    if (loading) {

        return (
            <div className="p-6">
                Loading Machine Learning reports...
            </div>
        );
    }

    if (error) {

        return (

            <div className="p-6">

                <p className="text-red-600">
                    {error}
                </p>

                <button
                    onClick={fetchData}
                    className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg"
                >
                    Try Again
                </button>

            </div>
        );
    }

    return (

        <div className="space-y-6">

            {/* Header */}

            <div>

                <h1 className="text-3xl font-bold">
                    Machine Learning Dashboard
                </h1>

                <p className="text-slate-500 mt-2">
                    Customer Segmentation and Churn Analysis
                </p>

                <p className="text-sm text-amber-700 mt-2">
                    Source: Historical demonstration dataset.
                    These are not predictions for your uploaded CSV.
                </p>

            </div>


            {/* Statistics Cards */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

                {stats.map(item => (

                    <div
                        key={item.title}
                        className="bg-white border rounded-2xl p-5 shadow-sm"
                    >

                        <item.icon
                            className="text-indigo-600 mb-3"
                            size={28}
                        />

                        <p className="text-sm text-slate-500">
                            {item.title}
                        </p>

                        <h2 className="text-2xl font-bold mt-2">
                            {item.value}
                        </h2>

                    </div>

                ))}

            </div>


            {/* Charts */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                {/* Segmentation Chart */}

                <div className="bg-white border rounded-2xl p-5 shadow-sm">

                    <h2 className="text-xl font-bold mb-5">
                        Customer Segmentation
                    </h2>

                    <ResponsiveContainer width="100%" height={320}>

                        <BarChart data={segments}>

                            <CartesianGrid
                                strokeDasharray="3 3"
                            />

                            <XAxis
                                dataKey="Segment"
                                tick={{ fontSize: 11 }}
                            />

                            <YAxis />

                            <Tooltip />

                            <Bar
                                dataKey="Customers"
                                radius={[6, 6, 0, 0]}
                            >

                                {segments.map((item, index) => (

                                    <Cell
                                        key={index}
                                        fill={
                                            COLORS[
                                                index % COLORS.length
                                            ]
                                        }
                                    />

                                ))}

                            </Bar>

                        </BarChart>

                    </ResponsiveContainer>

                </div>


                {/* Churn Risk Chart */}

                <div className="bg-white border rounded-2xl p-5 shadow-sm">

                    <h2 className="text-xl font-bold">
                        Customer Churn Risk
                    </h2>

                    <p className="text-sm text-slate-500 mb-4">
                        Based on {customers.length} loaded records
                    </p>

                    <ResponsiveContainer width="100%" height={320}>

                        <PieChart>

                            <Pie
                                data={riskData}
                                dataKey="value"
                                nameKey="name"
                                innerRadius={65}
                                outerRadius={110}
                                label
                            >

                                {riskData.map(item => (

                                    <Cell
                                        key={item.name}
                                        fill={riskColor(item.name)}
                                    />

                                ))}

                            </Pie>

                            <Tooltip />

                            <Legend />

                        </PieChart>

                    </ResponsiveContainer>

                </div>

            </div>


            {/* Model Performance */}

            <div className="bg-white border rounded-2xl p-5 shadow-sm">

                <h2 className="text-xl font-bold mb-5">
                    Random Forest Model Performance
                </h2>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">

                    {[
                        ["Accuracy", metrics.accuracy],
                        ["Precision", metrics.precision],
                        ["Recall", metrics.recall],
                        ["F1 Score", metrics.f1_score],
                        ["ROC AUC", metrics.roc_auc]

                    ].map(([name, value]) => (

                        <div
                            key={name}
                            className="bg-slate-50 rounded-xl p-4 text-center"
                        >

                            <p className="text-sm text-slate-500">
                                {name}
                            </p>

                            <h3 className="text-2xl font-bold text-indigo-600 mt-2">
                                {percent(value)}
                            </h3>

                        </div>

                    ))}

                </div>

            </div>


            {/* High Risk Customer Table */}

            <div className="bg-white border rounded-2xl p-5 shadow-sm">

                <h2 className="text-xl font-bold mb-5">
                    High Risk Customers
                </h2>

                <div className="overflow-x-auto">

                    <table className="w-full text-sm text-left">

                        <thead className="bg-slate-100">

                            <tr>

                                <th className="p-3">
                                    Customer ID
                                </th>

                                <th className="p-3">
                                    Recency
                                </th>

                                <th className="p-3">
                                    Frequency
                                </th>

                                <th className="p-3">
                                    Monetary
                                </th>

                                <th className="p-3">
                                    Model Risk Score
                                </th>

                                <th className="p-3">
                                    Risk Level
                                </th>

                            </tr>

                        </thead>

                        <tbody>

                            {highRisk.length === 0 && (

                                <tr>
                                    <td colSpan={6} className="p-4 text-slate-500">
                                        No high-risk customers in the loaded records.
                                    </td>
                                </tr>

                            )}

                            {[...highRisk]
                                .sort((a, b) =>
                                    Number(b.ChurnProbability) -
                                    Number(a.ChurnProbability)
                                )
                                .slice(0, 20)
                                .map((customer, index) => (

                                <tr
                                    key={index}
                                    className="border-b"
                                >

                                    <td className="p-3">
                                        {customer.CustomerID}
                                    </td>

                                    <td className="p-3">
                                        {customer.Recency} days
                                    </td>

                                    <td className="p-3">
                                        {customer.Frequency}
                                    </td>

                                    <td className="p-3">
                                        £{Number(customer.Monetary).toFixed(2)}
                                    </td>

                                    <td className="p-3">
                                        {percent(customer.ChurnProbability)}
                                    </td>

                                    <td className="p-3">

                                        <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full">
                                            High Risk
                                        </span>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

                <p className="text-xs text-slate-500 mt-4">
                    Showing up to 20 high-risk customers
                    from the loaded historical records.
                    Risk scores are not guaranteed probabilities.
                </p>

            </div>

        </div>

    );
}