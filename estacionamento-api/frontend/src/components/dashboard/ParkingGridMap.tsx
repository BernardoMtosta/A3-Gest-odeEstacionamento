import type { Vaga } from "../../types/estacionamento";

interface ParkingGridMapProps {
  grade: Vaga[][];
  selectedSpotId: string | null;
  onSelectSpot: (spot: Vaga) => void;
}

const spotStyles = {
  LIVRE: "bg-emerald-500 hover:bg-emerald-600",
  OCUPADA: "bg-red-500 hover:bg-red-600",
  MANUTENCAO: "bg-amber-400 hover:bg-amber-500",
};

const statusLabels = {
  LIVRE: "Livre",
  OCUPADA: "Ocupada",
  MANUTENCAO: "Em manutenção",
};

function ParkingGridMap({
  grade,
  selectedSpotId,
  onSelectSpot,
}: ParkingGridMapProps) {
  const spotsPerRow = Math.max(0, ...grade.map((row) => row.length));

  return (
    <article
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      id="resumo-vagas"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Mapa do pátio
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Visão rápida das vagas por fila
          </p>
        </div>
        <a
          className="shrink-0 text-[11px] font-medium text-blue-700 hover:text-blue-900"
          href="#mapa-vagas"
        >
          Abrir mapa 3D
        </a>
      </div>

      {grade.length > 0 ? (
        <div className="mt-4 space-y-3">
          {grade.map((row, index) => (
            <div className="flex items-center gap-2" key={row[0]?.fila ?? index}>
              <span className="w-4 text-[10px] font-semibold text-slate-500">
                {row[0]?.fila ?? String.fromCharCode(65 + index)}
              </span>
              <div className="grid flex-1 grid-flow-col auto-cols-fr gap-1.5">
                {row.map((spot) => (
                  <button
                    aria-label={`${spot.id}, ${statusLabels[spot.status]}${spot.veiculo ? `, placa ${spot.veiculo.placa}` : ""}`}
                    aria-pressed={selectedSpotId === spot.id}
                    className={`flex h-9 min-w-0 items-center justify-center rounded-md text-[9px] font-semibold text-white transition sm:h-10 sm:text-[10px] ${spotStyles[spot.status]} ${
                      selectedSpotId === spot.id
                        ? "ring-2 ring-slate-900 ring-offset-2"
                        : ""
                    }`}
                    key={spot.id}
                    onClick={() => onSelectSpot(spot)}
                    type="button"
                  >
                    {spot.id}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-sm text-slate-500">
          A API não retornou vagas para exibir.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
        {(
          [
            ["bg-emerald-500", "Livre"],
            ["bg-red-500", "Ocupada"],
            ["bg-amber-400", "Manutenção"],
          ] as const
        ).map(([color, label]) => (
          <span
            className="inline-flex items-center gap-1.5 text-[10px] text-slate-500"
            key={label}
          >
            <span className={`size-2 rounded-full ${color}`} />
            {label}
          </span>
        ))}
      </div>
    </article>
  );
}

export default ParkingGridMap;
