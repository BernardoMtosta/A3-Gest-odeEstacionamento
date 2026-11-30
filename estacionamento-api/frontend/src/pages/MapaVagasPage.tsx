import { useCallback, useEffect, useRef, useState } from "react";
import ParkingMap from "../components/dashboard/ParkingMap";
import SelectedSpotCard from "../components/dashboard/SelectedSpotCard";
import StatusBadge from "../components/ui/StatusBadge";
import { estacionamentoApi } from "../services/estacionamento-api";
import type { Relatorio, Vaga } from "../types/estacionamento";

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocorreu um erro inesperado ao comunicar com a API.";
}

function MapaVagasPage() {
  const [report, setReport] = useState<Relatorio | null>(null);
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

  const refreshReport = useCallback(async () => {
    if (hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);

    try {
      const nextReport = await estacionamentoApi.obterRelatorio();
      const spots = nextReport.grade.flat();
      setReport(nextReport);
      setSelectedSpotId((currentId) => {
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
    void refreshReport();
    const intervalId = window.setInterval(() => {
      void refreshReport();
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [refreshReport]);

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
      await refreshReport();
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
      await refreshReport();
    } catch (error) {
      setOperationMessage({ type: "error", text: messageFromError(error) });
    } finally {
      setUpdatingSpotId(null);
    }
  }

  if (!report && loading) {
    return (
      <div
        aria-live="polite"
        className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-sm"
        role="status"
      >
        Carregando o mapa de vagas...
      </div>
    );
  }

  if (!report) {
    return (
      <section
        aria-labelledby="map-error-title"
        className="rounded-xl border border-red-200 bg-white p-6 shadow-sm"
        role="alert"
      >
        <h2 className="text-base font-semibold text-slate-900" id="map-error-title">
          Não foi possível carregar o mapa de vagas
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {loadError ?? "A API não retornou os dados do estacionamento."}
        </p>
        <button
          className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-60"
          disabled={refreshing}
          onClick={() => void refreshReport()}
          type="button"
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  const selectedSpot =
    report.grade.flat().find((spot) => spot.id === selectedSpotId) ??
    report.grade.flat().find((spot) => spot.status === "OCUPADA") ??
    report.grade.flat()[0] ??
    null;
  const updatedTime = lastUpdated
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(lastUpdated)
    : null;
  const summary = [
    { label: "Livres", count: report.livres, tone: "success" as const },
    { label: "Ocupadas", count: report.ocupadas, tone: "warning" as const },
    {
      label: "Manutenção",
      count: report.emManutencao,
      tone: "neutral" as const,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-xs text-slate-500">
          {updatedTime ? `Atualizado às ${updatedTime}` : "Aguardando atualização"}
          {refreshing ? " · Atualizando..." : ""}
        </p>
        <button
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          disabled={refreshing}
          onClick={() => void refreshReport()}
          type="button"
        >
          Atualizar mapa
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
        aria-label="Resumo das vagas"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {summary.map((item) => (
          <div
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
            key={item.label}
          >
            <span className="text-sm text-slate-600">{item.label}</span>
            <StatusBadge tone={item.tone}>{String(item.count)}</StatusBadge>
          </div>
        ))}
      </section>

      <section
        aria-label="Mapa tridimensional e detalhes da vaga"
        className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]"
      >
        <ParkingMap
          grade={report.grade}
          onSelectSpot={(spot) => setSelectedSpotId(spot.id)}
          selectedSpotId={selectedSpot?.id ?? null}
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

export default MapaVagasPage;
