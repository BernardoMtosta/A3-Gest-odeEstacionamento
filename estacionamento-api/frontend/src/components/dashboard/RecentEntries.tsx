import type { RecentEntry } from "../../types/parking-dashboard";

interface RecentEntriesProps {
  entries: RecentEntry[];
}

function RecentEntries({ entries }: RecentEntriesProps) {
  return (
    <article
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      id="entradas"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Últimas entradas
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Veículos registrados no estacionamento
          </p>
        </div>
        <span className="text-[10px] text-slate-400">
          {entries.length} registros
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[380px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400">
              <th className="pb-2 font-medium">Horário</th>
              <th className="pb-2 font-medium">Placa</th>
              <th className="pb-2 text-right font-medium">Vaga</th>
            </tr>
          </thead>
          <tbody>
            {entries.length > 0 ? (
              entries.map((entry) => (
                <tr
                  className="border-b border-slate-50 last:border-0"
                  key={`${entry.timestamp}-${entry.plate}`}
                >
                  <td className="py-2.5 text-slate-500">{entry.time}</td>
                  <td className="py-2.5 font-semibold tracking-wide text-slate-800">
                    {entry.plate}
                  </td>
                  <td className="py-2.5 text-right text-slate-600">
                    {entry.spot}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  className="py-6 text-center text-slate-500"
                  colSpan={3}
                >
                  Nenhuma entrada registrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export default RecentEntries;
