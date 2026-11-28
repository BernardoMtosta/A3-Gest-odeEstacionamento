import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MetricCard from "../components/dashboard/MetricCard";
import { estacionamentoApi } from "../services/estacionamento-api";
import type { Historico, Registro } from "../types/estacionamento";
import { formatCurrency } from "../utils/dashboard";

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocorreu um erro inesperado ao consultar o histórico.";
}

function HistoricoPage() {
  const [history, setHistory] = useState<Historico | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const hasLoadedRef = useRef(false);

  const refreshHistory = useCallback(async () => {
    if (hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);

    try {
      const nextHistory = await estacionamentoApi.obterHistorico();
      setHistory(nextHistory);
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
    void refreshHistory();
    const intervalId = window.setInterval(() => {
      void refreshHistory();
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [refreshHistory]);

  const sortedRecords = useMemo(() => {
    if (!history) {
      return [];
    }

    return [...history.registros].sort((first, second) => {
      const firstExit = new Date(first.horaSaida).getTime();
      const secondExit = new Date(second.horaSaida).getTime();
      const firstIsValid = Number.isFinite(firstExit);
      const secondIsValid = Number.isFinite(secondExit);

      if (firstIsValid && secondIsValid) {
        return secondExit - firstExit;
      }
      if (firstIsValid) {
        return -1;
      }
      if (secondIsValid) {
        return 1;
      }
      return 0;
    });
  }, [history]);

  const filteredRecords = useMemo(() => {
    const searchTerm = search.trim().toUpperCase();
    if (!searchTerm) {
      return sortedRecords;
    }

    return sortedRecords.filter((record) =>
      `${record.placa} ${record.idVaga}`.toUpperCase().includes(searchTerm),
    );
  }, [search, sortedRecords]);

  if (!history && loading) {
    return (
      <div
        aria-live="polite"
        className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-sm"
        role="status"
      >
        Carregando o histórico de estacionamento...
      </div>
    );
  }

  if (!history) {
    return (
      <section
        aria-labelledby="history-error-title"
        className="rounded-xl border border-red-200 bg-white p-6 shadow-sm"
        role="alert"
      >
        <h2
          className="text-base font-semibold text-slate-900"
          id="history-error-title"
        >
          Não foi possível carregar o histórico
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {loadError ?? "A API não retornou os registros de estacionamento."}
        </p>
        <button
          className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-60"
          disabled={refreshing}
          onClick={() => void refreshHistory()}
          type="button"
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  const latestRecord: Registro | undefined = sortedRecords[0];
  const averageValue =
    history.quantidade > 0
      ? formatCurrency(history.totalArrecadado / history.quantidade)
      : formatCurrency(0);
  const updatedTime = lastUpdated
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(lastUpdated)
    : null;
  const metrics = [
    {
      label: "Estadias finalizadas",
      value: String(history.quantidade),
      detail: "Saídas registradas no histórico",
      accent: "blue",
    },
    {
      label: "Arrecadação total",
      value: formatCurrency(history.totalArrecadado),
      detail: "Soma dos valores recebidos",
      accent: "green",
    },
    {
      label: "Ticket médio",
      value: averageValue,
      detail: "Valor médio por estadia",
      accent: "amber",
    },
    {
      label: "Última saída",
      value: latestRecord?.horaSaidaFormatada ?? "—",
      detail: latestRecord
        ? `${latestRecord.placa} · vaga ${latestRecord.idVaga}`
        : "Nenhuma saída registrada",
      accent: "slate",
    },
  ] as const;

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
          onClick={() => void refreshHistory()}
          type="button"
        >
          Atualizar histórico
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

      <section
        aria-label="Resumo do histórico"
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
        aria-labelledby="history-records-title"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2
              className="text-sm font-semibold text-slate-900"
              id="history-records-title"
            >
              Registros de entrada e saída
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              {filteredRecords.length} de {history.registros.length} registros
            </p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <span className="sr-only">Buscar por placa ou vaga</span>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.7"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Buscar por placa ou vaga"
              type="search"
              value={search}
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3 font-medium">Placa</th>
                <th className="px-4 py-3 font-medium">Vaga</th>
                <th className="px-4 py-3 font-medium">Entrada</th>
                <th className="px-4 py-3 font-medium">Saída</th>
                <th className="px-4 py-3 font-medium">Permanência</th>
                <th className="px-5 py-3 text-right font-medium">Valor</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record) => (
                  <tr
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70"
                    key={`${record.placa}-${record.horaEntrada}-${record.horaSaida}`}
                  >
                    <td className="px-5 py-3.5 font-semibold tracking-wide text-slate-800">
                      {record.placa}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">
                        {record.idVaga}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500">
                      {record.horaEntradaFormatada}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500">
                      {record.horaSaidaFormatada}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {record.permanenciaFormatada}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-slate-800">
                      {formatCurrency(record.valor)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-5 py-12 text-center" colSpan={6}>
                    <p className="text-sm font-medium text-slate-600">
                      {search
                        ? "Nenhum registro corresponde à busca."
                        : "Nenhuma estadia finalizada foi registrada."}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {search
                        ? "Confira a placa ou o código da vaga e tente novamente."
                        : "Os registros aparecerão aqui após a saída dos veículos."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default HistoricoPage;
