type StatusBadgeTone = "neutral" | "success" | "warning";

interface StatusBadgeProps {
  children: string;
  tone?: StatusBadgeTone;
}

const toneClasses: Record<StatusBadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
};

function StatusBadge({ children, tone = "neutral" }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${toneClasses[tone]}`}
    >
      <span
        className="size-2 rounded-full bg-current"
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

export default StatusBadge;
