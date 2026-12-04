export default function StatCard({
  title,
  value,
  icon: Icon
}) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">

      <div className="flex items-center justify-between">

        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <h2 className="text-3xl font-bold mt-3">
            {value}
          </h2>
        </div>

        <div className="bg-indigo-100 text-indigo-600 p-3 rounded-xl">
          <Icon size={25} />
        </div>

      </div>

    </div>
  );
}