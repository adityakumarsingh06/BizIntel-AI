import { useEffect, useState } from "react";

import {
    PoundSterling,
    Users,
    Package,
    ShoppingCart
} from "lucide-react";

import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    ResponsiveContainer
} from "recharts";

import api from "../services/api";
import StatCard from "../components/StatCard";
import DataTable from "../components/DataTable";

const currency = (value) =>
    Number(value).toLocaleString("en-GB", {
        style: "currency",
        currency: "GBP"
    });

export default function Analytics() {

    const [summary, setSummary] = useState(null);
    const [monthly, setMonthly] = useState([]);
    const [products, setProducts] = useState([]);
    const [countries, setCountries] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        const loadAnalytics = async () => {

            try {

                const responses = await Promise.all([
                    api.get("/analytics/summary"),
                    api.get("/analytics/monthly-revenue"),
                    api.get("/analytics/top-products"),
                    api.get("/analytics/countries"),
                    api.get("/analytics/top-customers")
                ]);

                setSummary(responses[0].data);

                setMonthly(
                    responses[1].data.map(row => ({
                        ...row,
                        revenue: Number(row.revenue)
                    }))
                );

                setProducts(
                    responses[2].data.map(row => ({
                        ...row,
                        id: row.stock_code
                    }))
                );

                setCountries(
                    responses[3].data.map(row => ({
                        ...row,
                        revenue: Number(row.revenue)
                    }))
                );

                setCustomers(
                    responses[4].data.map(row => ({
                        ...row,
                        id: row.customer_id
                    }))
                );

            } catch (err) {

                console.error(err);
                setError("Failed to load analytics");

            } finally {

                setLoading(false);
            }
        };

        loadAnalytics();

    }, []);

    if (loading) {
        return <p>Loading analytics...</p>;
    }

    if (error) {
        return <p className="text-red-600">{error}</p>;
    }

    if (!summary || Number(summary.total_transactions) === 0) {
        return <h1>Please upload a dataset first.</h1>;
    }

    return (
        <div>

            <h1 className="text-3xl font-bold">
                Business Analytics
            </h1>

            <p className="text-slate-500 mt-2 mb-8">
                Insights from your uploaded dataset
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                <StatCard
                    title="Total Revenue"
                    value={currency(summary.total_revenue)}
                    icon={PoundSterling}
                />

                <StatCard
                    title="Total Customers"
                    value={summary.total_customers}
                    icon={Users}
                />

                <StatCard
                    title="Total Products"
                    value={summary.total_products}
                    icon={Package}
                />

                <StatCard
                    title="Total Orders"
                    value={summary.total_orders}
                    icon={ShoppingCart}
                />

            </div>

            <div className="bg-white rounded-xl p-6 mt-8 shadow-sm">

                <h2 className="text-xl font-semibold mb-5">
                    Monthly Revenue
                </h2>

                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip formatter={currency} />

                        <Line
                            type="monotone"
                            dataKey="revenue"
                            stroke="#6366f1"
                            strokeWidth={3}
                        />
                    </LineChart>
                </ResponsiveContainer>

            </div>

            <div className="bg-white rounded-xl p-6 mt-8 shadow-sm">

                <h2 className="text-xl font-semibold mb-5">
                    Revenue by Country
                </h2>

                <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={countries}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis
                            dataKey="country"
                            angle={-20}
                            textAnchor="end"
                            height={80}
                        />

                        <YAxis />
                        <Tooltip formatter={currency} />

                        <Bar
                            dataKey="revenue"
                            fill="#6366f1"
                        />
                    </BarChart>
                </ResponsiveContainer>

            </div>

            <div className="mt-8">

                <h2 className="text-xl font-semibold mb-5">
                    Top 10 Products
                </h2>

                <DataTable
                    columns={[
                        {
                            key: "product",
                            label: "Product"
                        },
                        {
                            key: "quantity",
                            label: "Quantity Sold"
                        },
                        {
                            key: "revenue",
                            label: "Revenue",
                            render: currency
                        }
                    ]}
                    data={products}
                />

            </div>

            <div className="mt-8">

                <h2 className="text-xl font-semibold mb-5">
                    Top 10 Customers
                </h2>

                <DataTable
                    columns={[
                        {
                            key: "customer_id",
                            label: "Customer ID"
                        },
                        {
                            key: "orders",
                            label: "Orders"
                        },
                        {
                            key: "spending",
                            label: "Total Spending",
                            render: currency
                        }
                    ]}
                    data={customers}
                />

            </div>

        </div>
    );
}