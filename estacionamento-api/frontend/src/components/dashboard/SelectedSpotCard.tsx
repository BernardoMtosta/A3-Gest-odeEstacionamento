import type { Vaga } from "../../types/estacionamento";
import { formatCurrency } from "../../utils/dashboard";
import StatusBadge from "../ui/StatusBadge";

interface SelectedSpotCardProps {
  spot: Vaga | null;
  isUpdating: boolean;
  onRegisterExit: (spot: Vaga) => void;
  onToggleMaintenance: (spot: Vaga, isMaintenance: boolean) => void;
}

function SelectedSpotCard({
  spot,
  isUpdating,
  onRegisterExit,
  onToggleMaintenance,
}: SelectedSpotCardProps) {
  if (!spot) {
    return (
      <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">
          Nenhuma vaga selecionada
        </h2>
        <p className="mt-2 text-xs text-slate-500">
          Selecione uma vaga no mapa para consultar os detalhes.
        </p>
      </article>
    );
  }

  const status =
    spot.status === "OCUPADA"
      ? "Ocupada"
      : spot.status === "LIVRE"
        ? "Livre"
        : "Em manutenção";
  const tone =
    spot.status === "OCUPADA"
      ? "warning"
      : spot.status === "LIVRE"
        ? "success"
        : "neutral";

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Vaga {spot.id} selecionada
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Informações atualizadas pela API
          </p>
        </div>
        <StatusBadge tone={tone}>{status}</StatusBadge>
      </div>

      {spot.veiculo ? (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            {[
              ["Placa", spot.veiculo.placa],
              ["Entrada", spot.veiculo.horaEntradaFormatada],
              ["Tempo decorrido", spot.veiculo.permanenciaFormatada],
              ["Valor atual", formatCurrency(spot.veiculo.valorParcial)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[10px] text-slate-500">{label}</dt>
                <dd className="mt-0.5 text-xs font-medium text-slate-800">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
              disabled={isUpdating}
              onClick={() => onRegisterExit(spot)}
              type="button"
            >
              {isUpdating ? "Registrando..." : "Registrar saída"}
            </button>
          </div>
        </>
      ) : (
        <div className="mt-5 rounded-lg bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-700">
            {spot.status === "LIVRE"
              ? "Esta vaga está disponível."
              : "Esta vaga está temporariamente indisponível."}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {spot.status === "LIVRE"
              ? "Você pode colocá-la em manutenção."
              : "Libere a vaga para voltar a usá-la."}
          </p>
          <button
            className="mt-4 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-white disabled:cursor-wait disabled:opacity-60"
            disabled={isUpdating}
            onClick={() =>
              onToggleMaintenance(spot, spot.status === "LIVRE")
            }
            type="button"
          >
            {isUpdating
              ? "Atualizando..."
              : spot.status === "LIVRE"
                ? "Pôr em manutenção"
                : "Liberar vaga"}
          </button>
        </div>
      )}
    </article>
  );
}

export default SelectedSpotCard;
