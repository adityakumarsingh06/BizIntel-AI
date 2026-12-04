import { useEffect, useState } from "react";

import {
  IndianRupee,
  Users,
  Package,
  ShoppingCart
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import api from "../services/api";
import StatCard from "../components/StatCard";
import DataTable from "../components/DataTable";

const currency = (value) =>
  Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  });

export default function Dashboard() {

  const [stats, setStats] = useState(null);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    const fetchData = async () => {
      try {

        const [statsResponse, salesResponse] =
          await Promise.all([
            api.get("/dashboard"),
            api.get("/sales")
          ]);

        setStats(statsResponse.data);
        setSales(salesResponse.data);

      } catch (err) {
        console.error(err);
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();

  }, []);

  const productRevenue = new Map();

  sales.forEach((sale) => {
    const name = sale.product_name;

    productRevenue.set(
      name,
      (productRevenue.get(name) || 0)
        + Number(sale.total_amount)
    );
  });

  const chartData = Array.from(
    productRevenue,
    ([name, revenue]) => ({
      name,
      revenue
    })
  );

  if (loading) {
    return <p>Loading dashboard...</p>;
  }

  if (error) {
    return (
      <p className="text-red-600">{error}</p>
    );
  }

  return (
    <div>

      <h1 className="text-3xl font-bold">
        Business Overview
      </h1>

      <p className="text-slate-500 mt-2 mb-8">
        Monitor your business performance
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

        <StatCard
          title="Total Revenue"
          value={currency(stats.totalRevenue)}
          icon={IndianRupee}
        />

        <StatCard
          title="Total Customers"
          value={stats.totalCustomers}
          icon={Users}
        />

        <StatCard
          title="Total Products"
          value={stats.totalProducts}
          icon={Package}
        />

        <StatCard
          title="Total Sales"
          value={stats.totalSales}
          icon={ShoppingCart}
        />

      </div>

      <div className="bg-white rounded-xl p-6 mt-8 shadow-sm">

        <h2 className="text-xl font-semibold mb-6">
          Revenue by Product
        </h2>

        <ResponsiveContainer
          width="100%"
          height={320}
        >
          <BarChart data={chartData}>

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis dataKey="name" />
            <YAxis />

            <Tooltip
              formatter={(value) => currency(value)}
            />

            <Bar
              dataKey="revenue"
              fill="#6366f1"
              radius={[6, 6, 0, 0]}
            />

          </BarChart>
        </ResponsiveContainer>

      </div>

      <div className="mt-8">

        <h2 className="text-xl font-semibold mb-5">
          Recent Transactions
        </h2>

        <DataTable
          columns={[
            {
              key: "customer_name",
              label: "Customer"
            },
            {
              key: "product_name",
              label: "Product"
            },
            {
              key: "quantity",
              label: "Quantity"
            },
            {
              key: "total_amount",
              label: "Amount",
              render: currency
            }
          ]}
          data={[...sales]
            .sort((a, b) =>
              new Date(b.sale_date) -
              new Date(a.sale_date)
            )
            .slice(0, 5)}
        />

      </div>

    </div>
  );
}