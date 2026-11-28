interface MetricCardProps {
  label: string;
  value: string;
  detail: string;
  accent?: "green" | "blue" | "amber" | "slate";
}

const accentClasses = {
  green: "bg-emerald-50 text-emerald-700",
  blue: "bg-blue-50 text-blue-700",
  amber: "bg-amber-50 text-amber-700",
  slate: "bg-slate-100 text-slate-600",
};

function MetricCard({
  label,
  value,
  detail,
  accent = "slate",
}: MetricCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <span
          className={`size-2 rounded-full ${accentClasses[accent].split(" ")[0]}`}
          aria-hidden="true"
        />
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
    </article>
  );
}

export default MetricCard;
