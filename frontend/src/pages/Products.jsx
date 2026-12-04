import { useEffect, useState } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";

export default function Products() {

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    api.get("/products")
      .then((res) => setProducts(res.data))
      .catch(() => setError("Failed to load products"))
      .finally(() => setLoading(false));

  }, []);

  return (
    <div>

      <h1 className="text-3xl font-bold">
        Products
      </h1>

      <p className="text-slate-500 mt-2 mb-6">
        Monitor products and inventory
      </p>

      {loading ? (
        <p>Loading products...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Product" },
            { key: "category", label: "Category" },
            {
              key: "price",
              label: "Price",
              render: (value) =>
                `₹${Number(value).toLocaleString("en-IN")}`
            },
            { key: "stock", label: "Stock" }
          ]}
          data={products}
        />
      )}

    </div>
  );
}