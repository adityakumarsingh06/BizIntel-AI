import { useEffect, useState } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";

export default function Sales() {

  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    api.get("/sales")
      .then((res) => setSales(res.data))
      .catch(() => setError("Failed to load sales"))
      .finally(() => setLoading(false));

  }, []);

  return (
    <div>

      <h1 className="text-3xl font-bold">
        Sales Transactions
      </h1>

      <p className="text-slate-500 mt-2 mb-6">
        View all business transactions
      </p>

      {loading ? (
        <p>Loading sales...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <DataTable
          columns={[
            { key: "id", label: "ID" },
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
              render: (value) =>
                `₹${Number(value).toLocaleString("en-IN")}`
            },
            {
              key: "sale_date",
              label: "Date",
              render: (value) =>
                new Date(value).toLocaleDateString("en-IN")
            }
          ]}
          data={sales}
        />
      )}

    </div>
  );
}