import type { HourlyMovement } from "../../types/parking-dashboard";

interface MovementChartProps {
  movement: HourlyMovement[];
}

function MovementChart({ movement }: MovementChartProps) {
  const maxValue = Math.max(
    4,
    ...movement.flatMap((item) => [item.entries, item.exits]),
  );
  const baseline = 178;
  const chartHeight = 132;
  const xPosition = (index: number) => 47 + index * 45;
  const yPosition = (value: number) =>
    baseline - (value / maxValue) * chartHeight;
  const exitPoints = movement
    .map((item, index) => `${xPosition(index)},${yPosition(item.exits)}`)
    .join(" ");

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Movimento por hora
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Entradas e saídas registradas hoje
          </p>
        </div>
        <span className="rounded-md bg-slate-50 px-2 py-1 text-[10px] text-slate-500">
          Hoje
        </span>
      </div>

      <div className="mt-4">
        <svg
          aria-label="Gráfico de entradas e saídas por hora"
          className="h-52 w-full overflow-visible"
          role="img"
          viewBox="0 0 590 220"
        >
          {[0, 1, 2, 3, 4].map((step) => {
            const value = Math.round((maxValue / 4) * step);
            const y = baseline - (chartHeight / 4) * step;
            return (
              <g key={step}>
                <line
                  stroke="#e9edf2"
                  strokeDasharray="3 4"
                  x1="42"
                  x2="574"
                  y1={y}
                  y2={y}
                />
                <text
                  fill="#94a3b8"
                  fontSize="9"
                  textAnchor="end"
                  x="32"
                  y={y + 3}
                >
                  {value}
                </text>
              </g>
            );
          })}
          {movement.map((item, index) => {
            const barHeight = (item.entries / maxValue) * chartHeight;
            return (
              <rect
                fill="#252a32"
                height={barHeight}
                key={item.hour}
                rx="2"
                width="20"
                x={xPosition(index) - 15}
                y={baseline - barHeight}
              />
            );
          })}
          <polyline
            fill="none"
            points={exitPoints}
            stroke="#f59e0b"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
          {movement.map((item, index) => (
            <circle
              cx={xPosition(index)}
              cy={yPosition(item.exits)}
              fill="white"
              key={item.hour}
              r="3"
              stroke="#f59e0b"
              strokeWidth="2"
            />
          ))}
          {movement.map((item, index) => (
            <text
              fill="#94a3b8"
              fontSize="9"
              key={item.hour}
              textAnchor="middle"
              x={xPosition(index)}
              y="205"
            >
              {item.hour}
            </text>
          ))}
        </svg>
      </div>
      <div className="mt-1 flex flex-wrap gap-4 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-slate-800" />
          Entradas
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 bg-amber-500" />
          Saídas
        </span>
      </div>
    </article>
  );
}

export default MovementChart;
