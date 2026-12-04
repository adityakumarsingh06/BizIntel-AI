export default function DataTable({
  columns,
  data
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-x-auto">

      <table className="w-full text-left">

        <thead className="bg-slate-100">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className="p-4 text-sm font-semibold"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>

          {data.map((row) => (
            <tr
              key={row.id}
              className="border-b border-slate-100 hover:bg-slate-50"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className="p-4 text-sm"
                >
                  {column.render
                    ? column.render(row[column.key])
                    : row[column.key]}
                </td>
              ))}
            </tr>
          ))}

          {data.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className="p-8 text-center text-slate-500"
              >
                No records found
              </td>
            </tr>
          )}

        </tbody>

      </table>

    </div>
  );
}