import { useEffect, useState } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";

export default function Customers() {

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    api.get("/customers")
      .then((res) => setCustomers(res.data))
      .catch(() => setError("Failed to load customers"))
      .finally(() => setLoading(false));

  }, []);

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase()
        .includes(search.toLowerCase())
  );

  return (
    <div>

      <h1 className="text-3xl font-bold">
        Customers
      </h1>

      <p className="text-slate-500 mt-2 mb-6">
        View your business customers
      </p>

      <input
        type="text"
        placeholder="Search customers..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="bg-white border border-slate-200 rounded-lg p-3 mb-6 w-full sm:w-80"
      />

      {loading ? (
        <p>Loading customers...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "country", label: "Country" }
          ]}
          data={filteredCustomers}
        />
      )}

    </div>
  );
}