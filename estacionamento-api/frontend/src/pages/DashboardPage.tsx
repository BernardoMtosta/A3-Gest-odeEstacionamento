import { useCallback, useEffect, useRef, useState } from "react";
import MetricCard from "../components/dashboard/MetricCard";
import MovementChart from "../components/dashboard/MovementChart";
import ParkingGridMap from "../components/dashboard/ParkingGridMap";
import RecentEntries from "../components/dashboard/RecentEntries";
import SelectedSpotCard from "../components/dashboard/SelectedSpotCard";
import { estacionamentoApi } from "../services/estacionamento-api";
import type { Vaga } from "../types/estacionamento";
import type { DashboardData } from "../types/parking-dashboard";
import {
  formatAverageStay,
  formatCurrency,
  getHourlyMovement,
  getRecentEntries,
} from "../utils/dashboard";

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocorreu um erro inesperado ao comunicar com a API.";
}

function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [operationMessage, setOperationMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [updatingSpotId, setUpdatingSpotId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const hasLoadedRef = useRef(false);

  const refreshData = useCallback(async () => {
    if (hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);

    try {
      const [relatorio, historico, veiculos] = await Promise.all([
        estacionamentoApi.obterRelatorio(),
        estacionamentoApi.obterHistorico(),
        estacionamentoApi.listarVeiculos(),
      ]);
      const nextData = { relatorio, historico, veiculos };

      setData(nextData);
      setSelectedSpotId((currentId) => {
        const spots = relatorio.grade.flat();
        if (spots.some((spot) => spot.id === currentId)) {
          return currentId;
        }
        return (
          spots.find((spot) => spot.status === "OCUPADA")?.id ??
          spots[0]?.id ??
          null
        );
      });
      setLastUpdated(new Date());
      hasLoadedRef.current = true;
    } catch (error) {
      setLoadError(messageFromError(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
    const intervalId = window.setInterval(() => {
      void refreshData();
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [refreshData]);

  async function registerExit(spot: Vaga) {
    if (!spot.veiculo) {
      return;
    }

    setUpdatingSpotId(spot.id);
    setOperationMessage(null);
    try {
      const result = await estacionamentoApi.registrarSaida({
        placa: spot.veiculo.placa,
      });
      setOperationMessage({ type: "success", text: result.mensagem });
      await refreshData();
    } catch (error) {
      setOperationMessage({ type: "error", text: messageFromError(error) });
    } finally {
      setUpdatingSpotId(null);
    }
  }

  async function toggleMaintenance(spot: Vaga, isMaintenance: boolean) {
    setUpdatingSpotId(spot.id);
    setOperationMessage(null);
    try {
      await estacionamentoApi.definirManutencao(spot.id, isMaintenance);
      setOperationMessage({
        type: "success",
        text: isMaintenance
          ? `A vaga ${spot.id} entrou em manutenção.`
          : `A vaga ${spot.id} foi liberada.`,
      });
      await refreshData();
    } catch (error) {
      setOperationMessage({ type: "error", text: messageFromError(error) });
    } finally {
      setUpdatingSpotId(null);
    }
  }

  if (!data && loading) {
    return (
      <div
        aria-live="polite"
        className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-sm"
        role="status"
      >
        Conectando ao estacionamento...
      </div>
    );
  }

  if (!data) {
    return (
      <section
        aria-labelledby="api-error-title"
        className="rounded-xl border border-red-200 bg-white p-6 shadow-sm"
        role="alert"
      >
        <h2 className="text-base font-semibold text-slate-900" id="api-error-title">
          Não foi possível carregar o painel
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {loadError ?? "A API não retornou os dados do estacionamento."}
        </p>
        <button
          className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-60"
          disabled={refreshing}
          onClick={() => void refreshData()}
          type="button"
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  const spots = data.relatorio.grade.flat();
  const selectedSpot =
    spots.find((spot) => spot.id === selectedSpotId) ??
    spots.find((spot) => spot.status === "OCUPADA") ??
    spots[0] ??
    null;
  const metrics = [
    {
      label: "Vagas livres",
      value: `${data.relatorio.livres} de ${data.relatorio.totalVagas}`,
      detail: `${data.relatorio.taxaOcupacao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% de ocupação`,
      accent: "green",
    },
    {
      label: "Carros no pátio",
      value: String(data.relatorio.ocupadas),
      detail: "Estacionados neste momento",
      accent: "blue",
    },
    {
      label: "Arrecadação total",
      value: formatCurrency(data.historico.totalArrecadado),
      detail: `${data.historico.quantidade} saídas registradas`,
      accent: "amber",
    },
    {
      label: "Permanência média",
      value: formatAverageStay(data.veiculos),
      detail: "Dos veículos no pátio",
      accent: "slate",
    },
  ] as const;
  const updatedTime = lastUpdated
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(lastUpdated)
    : null;

  return (
    <div className="space-y-5" id="painel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500" aria-live="polite">
          {updatedTime ? `Atualizado às ${updatedTime}` : "Aguardando atualização"}
          {refreshing ? " · Atualizando..." : ""}
        </p>
        <button
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          disabled={refreshing}
          onClick={() => void refreshData()}
          type="button"
        >
          Atualizar painel
        </button>
      </div>

      {loadError && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="alert"
        >
          A atualização falhou. Exibindo os últimos dados carregados. {loadError}
        </div>
      )}
      {operationMessage && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            operationMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
          role={operationMessage.type === "error" ? "alert" : "status"}
        >
          {operationMessage.text}
        </div>
      )}

      <section
        aria-label="Indicadores do estacionamento"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((metric) => (
          <MetricCard
            accent={metric.accent}
            detail={metric.detail}
            key={metric.label}
            label={metric.label}
            value={metric.value}
          />
        ))}
      </section>

      <section
        aria-label="Movimento e ocupação do estacionamento"
        className="grid grid-cols-1 gap-4 xl:grid-cols-[1.08fr_1fr]"
      >
        <MovementChart
          movement={getHourlyMovement(data.veiculos, data.historico)}
        />
        <ParkingGridMap
          grade={data.relatorio.grade}
          onSelectSpot={(spot) => setSelectedSpotId(spot.id)}
          selectedSpotId={selectedSpot?.id ?? null}
        />
      </section>

      <section
        aria-label="Entradas e vaga selecionada"
        className="grid grid-cols-1 gap-4 xl:grid-cols-[1.08fr_1fr]"
      >
        <RecentEntries
          entries={getRecentEntries(data.veiculos, data.historico)}
        />
        <SelectedSpotCard
          isUpdating={updatingSpotId === selectedSpot?.id}
          onRegisterExit={(spot) => void registerExit(spot)}
          onToggleMaintenance={(spot, isMaintenance) =>
            void toggleMaintenance(spot, isMaintenance)
          }
          spot={selectedSpot}
        />
      </section>
    </div>
  );
}

export default DashboardPage;
