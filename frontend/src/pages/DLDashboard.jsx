import { useEffect, useState } from "react";

import {
    TrendingUp,
    Calendar,
    AlertTriangle,
    Activity
} from "lucide-react";

import {
    LineChart,
    Line,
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


export default function DLDashboard() {

    const [forecast, setForecast] = useState([]);
    const [forecastInfo, setForecastInfo] = useState({});
    const [forecastMetrics, setForecastMetrics] = useState({});

    const [anomalies, setAnomalies] = useState([]);
    const [anomalyMetrics, setAnomalyMetrics] = useState({});

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    useEffect(() => {

        fetchData();

    }, []);


    const fetchData = async () => {

        try {

            setLoading(true);
            setError("");

            const [forecastResponse, anomalyResponse] =
                await Promise.all([

                    api.get("/ai/forecast", {
                        timeout: 40000
                    }),

                    api.get("/ai/anomalies?limit=100", {
                        timeout: 40000
                    })

                ]);

            const forecastData = forecastResponse.data;

            const anomalyData = anomalyResponse.data;

            setForecast(forecastData.forecast || []);

            setForecastInfo(forecastData);

            setForecastMetrics(forecastData.metrics || {});

            setAnomalies(anomalyData.anomalies || []);

            setAnomalyMetrics(anomalyData.metrics || {});

        } catch (error) {

            setError(
                error.response?.data?.message ||
                "Failed to load Deep Learning reports"
            );

        } finally {

            setLoading(false);

        }
    };


    const formatNumber = (value) => {

        if (value === undefined || value === null) {
            return "N/A";
        }

        return Number(value).toLocaleString("en-GB", {
            maximumFractionDigits: 2
        });
    };


    const formatMoney = (value) => {

        if (value === undefined || value === null) {
            return "N/A";
        }

        return Number(value).toLocaleString("en-GB", {
            style: "currency",
            currency: "GBP"
        });
    };


    const totalTransactions = Number(
        anomalyMetrics.total_transactions || 0
    );

    const totalAnomalies = Number(
        anomalyMetrics.total_anomalies || 0
    );

    const normalTransactions = Math.max(
        totalTransactions - totalAnomalies,
        0
    );

    const anomalyRate = totalTransactions > 0
        ? (
            totalAnomalies /
            totalTransactions * 100
        ).toFixed(2)
        : "N/A";


    const anomalyChartData = [

        {
            name: "Normal Transactions",
            value: normalTransactions,
            color: "#22c55e"
        },

        {
            name: "Unusual Transactions",
            value: totalAnomalies,
            color: "#ef4444"
        }

    ];


    const stats = [

        {
            title: "Total Forecast Sales",
            value: formatMoney(
                forecastInfo.total_predicted_sales
            ),
            icon: TrendingUp,
            color: "text-indigo-600"
        },

        {
            title: "Forecast Period",
            value: `${forecastInfo.forecast_days || forecast.length} Days`,
            icon: Calendar,
            color: "text-blue-600"
        },

        {
            title: "Detected Anomalies",
            value: formatNumber(totalAnomalies),
            icon: AlertTriangle,
            color: "text-red-600"
        },

        {
            title: "Anomaly Rate",
            value: anomalyRate === "N/A"
                ? "N/A"
                : `${anomalyRate}%`,
            icon: Activity,
            color: "text-orange-600"
        }

    ];


    if (loading) {

        return (
            <div className="p-6">
                Loading Deep Learning reports...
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
                    Deep Learning Dashboard
                </h1>

                <p className="text-slate-500 mt-2">
                    Sales Forecasting and Anomaly Detection
                </p>

                <p className="text-sm text-amber-700 mt-2">
                    Source: Historical demonstration dataset.
                    These forecasts are not current sales forecasts
                    or predictions for your uploaded dataset.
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
                            size={28}
                            className={`${item.color} mb-3`}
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


            {/* LSTM Sales Forecast */}

            <div className="bg-white border rounded-2xl p-5 shadow-sm">

                <h2 className="text-xl font-bold">
                    LSTM Sales Forecast
                </h2>

                <p className="text-sm text-slate-500 mb-5">
                    Predicted daily revenue following
                    the historical training period
                </p>

                {forecast.length > 0 ? (

                    <ResponsiveContainer
                        width="100%"
                        height={350}
                    >

                        <LineChart data={forecast}>

                            <CartesianGrid
                                strokeDasharray="3 3"
                            />

                            <XAxis
                                dataKey="Date"
                                tick={{ fontSize: 10 }}
                                tickFormatter={value =>
                                    String(value).slice(0, 10)
                                }
                            />

                            <YAxis
                                tickFormatter={value =>
                                    `£${formatNumber(value)}`
                                }
                            />

                            <Tooltip
                                formatter={value =>
                                    formatMoney(value)
                                }
                            />

                            <Legend />

                            <Line
                                type="monotone"
                                dataKey="PredictedSales"
                                name="Predicted Sales"
                                stroke="#6366f1"
                                strokeWidth={3}
                                dot={false}
                            />

                        </LineChart>

                    </ResponsiveContainer>

                ) : (

                    <p>No forecast records available.</p>

                )}

            </div>


            {/* LSTM Model Performance */}

            <div className="bg-white border rounded-2xl p-5 shadow-sm">

                <h2 className="text-xl font-bold mb-5">
                    LSTM Model Performance
                </h2>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                    {[
                        ["MAE", formatMoney(forecastMetrics.mae)],

                        ["RMSE", formatMoney(forecastMetrics.rmse)],

                        [
                            "Weekly Baseline MAE",
                            formatMoney(
                                forecastMetrics.weekly_baseline_mae
                            )
                        ],

                        [
                            "Training Epochs",
                            formatNumber(forecastMetrics.epochs)
                        ]

                    ].map(([name, value]) => (

                        <div
                            key={name}
                            className="bg-slate-50 rounded-xl p-4 text-center"
                        >

                            <p className="text-sm text-slate-500">
                                {name}
                            </p>

                            <h3 className="text-xl font-bold text-indigo-600 mt-2">
                                {value}
                            </h3>

                        </div>

                    ))}

                </div>

                <p className="text-xs text-slate-500 mt-4">
                    Lower MAE and RMSE generally indicate
                    smaller forecasting errors.
                </p>

            </div>


            {/* Anomaly Detection */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                <div className="bg-white border rounded-2xl p-5 shadow-sm">

                    <h2 className="text-xl font-bold mb-5">
                        Transaction Classification
                    </h2>

                    {totalTransactions > 0 ? (

                        <ResponsiveContainer
                            width="100%"
                            height={320}
                        >

                            <PieChart>

                                <Pie
                                    data={anomalyChartData}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={65}
                                    outerRadius={110}
                                >

                                    {anomalyChartData.map(item => (

                                        <Cell
                                            key={item.name}
                                            fill={item.color}
                                        />

                                    ))}

                                </Pie>

                                <Tooltip />

                                <Legend />

                            </PieChart>

                        </ResponsiveContainer>

                    ) : (

                        <p>No transaction metrics available.</p>

                    )}

                </div>


                {/* Autoencoder Statistics */}

                <div className="bg-white border rounded-2xl p-5 shadow-sm">

                    <h2 className="text-xl font-bold mb-5">
                        Autoencoder Model Statistics
                    </h2>

                    {[
                        [
                            "Total Transactions",
                            formatNumber(totalTransactions)
                        ],

                        [
                            "Normal Transactions",
                            formatNumber(normalTransactions)
                        ],

                        [
                            "Unusual Transactions",
                            formatNumber(totalAnomalies)
                        ],

                        [
                            "Reconstruction Threshold",
                            formatNumber(anomalyMetrics.threshold)
                        ],

                        [
                            "Training Epochs",
                            formatNumber(anomalyMetrics.epochs)
                        ]

                    ].map(([name, value]) => (

                        <div
                            key={name}
                            className="flex justify-between items-center border-b py-4"
                        >

                            <p className="text-sm text-slate-500">
                                {name}
                            </p>

                            <p className="font-bold">
                                {value}
                            </p>

                        </div>

                    ))}

                </div>

            </div>


            {/* Anomaly Detection Table */}

            <div className="bg-white border rounded-2xl p-5 shadow-sm">

                <h2 className="text-xl font-bold mb-2">
                    Unusual Transactions
                </h2>

                <p className="text-sm text-slate-500 mb-5">
                    Transactions flagged by the Autoencoder
                </p>

                <div className="overflow-x-auto">

                    <table className="w-full text-sm text-left">

                        <thead className="bg-slate-100">

                            <tr>

                                {[
                                    "Invoice",
                                    "Product",
                                    "Quantity",
                                    "Amount",
                                    "Error Score",
                                    "Status"
                                ].map(item => (

                                    <th
                                        key={item}
                                        className="p-3"
                                    >
                                        {item}
                                    </th>

                                ))}

                            </tr>

                        </thead>

                        <tbody>

                            {anomalies.length === 0 && (

                                <tr>

                                    <td
                                        colSpan={6}
                                        className="p-4 text-slate-500"
                                    >
                                        No anomaly records available.
                                    </td>

                                </tr>

                            )}

                            {[...anomalies]
                                .sort((a, b) =>
                                    Number(b.ReconstructionError) -
                                    Number(a.ReconstructionError)
                                )
                                .slice(0, 20)
                                .map((item, index) => (

                                    <tr
                                        key={index}
                                        className="border-b"
                                    >

                                        <td className="p-3">
                                            {item.InvoiceNo}
                                        </td>

                                        <td className="p-3">
                                            {item.Description}
                                        </td>

                                        <td className="p-3">
                                            {item.Quantity}
                                        </td>

                                        <td className="p-3">
                                            {formatMoney(item.TotalAmount)}
                                        </td>

                                        <td className="p-3">

                                            {Number(
                                                item.ReconstructionError || 0
                                            ).toFixed(4)}

                                        </td>

                                        <td className="p-3">

                                            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full">
                                                Unusual
                                            </span>

                                        </td>

                                    </tr>

                                ))}

                        </tbody>

                    </table>

                </div>

                <p className="text-xs text-slate-500 mt-4">
                    Showing up to 20 records from the loaded anomalies.
                    Unusual transactions are not confirmed fraud
                    and require further investigation.
                </p>

            </div>

        </div>

    );
}