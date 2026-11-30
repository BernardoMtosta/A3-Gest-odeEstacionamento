import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MetricCard from "../components/dashboard/MetricCard";
import MovementChart from "../components/dashboard/MovementChart";
import { estacionamentoApi } from "../services/estacionamento-api";
import type {
  Historico,
  Registro,
  VeiculoEstacionado,
} from "../types/estacionamento";
import type { HourlyMovement } from "../types/parking-dashboard";
import {
  formatCurrency,
  getHourlyMovement,
} from "../utils/dashboard";

type MovementFilter = "todas" | "entradas" | "saidas";

interface MovementEvent {
  id: string;
  type: "Entrada" | "Saída";
  plate: string;
  spot: string;
  timestamp: string;
  time: string;
  detail: string;
}

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocorreu um erro inesperado ao consultar as movimentações.";
}

function compareTimestamps(first: string, second: string): number {
  const firstTime = new Date(first).getTime();
  const secondTime = new Date(second).getTime();
  const firstIsValid = Number.isFinite(firstTime);
  const secondIsValid = Number.isFinite(secondTime);

  if (firstIsValid && secondIsValid) {
    return secondTime - firstTime;
  }
  if (firstIsValid) {
    return -1;
  }
  if (secondIsValid) {
    return 1;
  }
  return 0;
}

function buildMovementEvents(
  vehicles: VeiculoEstacionado[],
  history: Historico,
): MovementEvent[] {
  const activeEntries = vehicles.map((vehicle) => ({
    id: `entrada-${vehicle.placa}-${vehicle.horaEntrada}`,
    type: "Entrada" as const,
    plate: vehicle.placa,
    spot: vehicle.idVaga,
    timestamp: vehicle.horaEntrada,
    time: vehicle.horaEntradaFormatada,
    detail: "Veículo no pátio",
  }));
  const completedMovements = history.registros.flatMap((record: Registro) => [
    {
      id: `entrada-${record.placa}-${record.horaEntrada}`,
      type: "Entrada" as const,
      plate: record.placa,
      spot: record.idVaga,
      timestamp: record.horaEntrada,
      time: record.horaEntradaFormatada,
      detail: "Estadia finalizada",
    },
    {
      id: `saida-${record.placa}-${record.horaSaida}`,
      type: "Saída" as const,
      plate: record.placa,
      spot: record.idVaga,
      timestamp: record.horaSaida,
      time: record.horaSaidaFormatada,
      detail: `${record.permanenciaFormatada} · ${formatCurrency(record.valor)}`,
    },
  ]);

  return [...activeEntries, ...completedMovements].sort((first, second) =>
    compareTimestamps(first.timestamp, second.timestamp),
  );
}

function isToday(timestamp: string, today: Date): boolean {
  const date = new Date(timestamp);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function MovimentacaoPage() {
  const [vehicles, setVehicles] = useState<VeiculoEstacionado[]>([]);
  const [history, setHistory] = useState<Historico | null>(null);
  const [filter, setFilter] = useState<MovementFilter>("todas");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const hasLoadedRef = useRef(false);

  const refreshMovements = useCallback(async () => {
    if (hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setLoadError(null);

    try {
      const [nextVehicles, nextHistory] = await Promise.all([
        estacionamentoApi.listarVeiculos(),
        estacionamentoApi.obterHistorico(),
      ]);
      setVehicles(nextVehicles);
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
    void refreshMovements();
    const intervalId = window.setInterval(() => {
      void refreshMovements();
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [refreshMovements]);

  const events = useMemo(
    () => (history ? buildMovementEvents(vehicles, history) : []),
    [history, vehicles],
  );
  const filteredEvents = useMemo(() => {
    const searchTerm = search.trim().toUpperCase();
    return events.filter((event) => {
      const matchesType =
        filter === "todas" ||
        (filter === "entradas" && event.type === "Entrada") ||
        (filter === "saidas" && event.type === "Saída");
      const matchesSearch =
        !searchTerm ||
        `${event.plate} ${event.spot}`.toUpperCase().includes(searchTerm);
      return matchesType && matchesSearch;
    });
  }, [events, filter, search]);

  const chartMovement: HourlyMovement[] = useMemo(
    () => (history ? getHourlyMovement(vehicles, history) : []),
    [history, vehicles],
  );

  if (!history && loading) {
    return (
      <div
        aria-live="polite"
        className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-sm"
        role="status"
      >
        Carregando as movimentações...
      </div>
    );
  }

  if (!history) {
    return (
      <section
        aria-labelledby="movement-error-title"
        className="rounded-xl border border-red-200 bg-white p-6 shadow-sm"
        role="alert"
      >
        <h2
          className="text-base font-semibold text-slate-900"
          id="movement-error-title"
        >
          Não foi possível carregar as movimentações
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {loadError ?? "A API não retornou os dados de movimentação."}
        </p>
        <button
          className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-60"
          disabled={refreshing}
          onClick={() => void refreshMovements()}
          type="button"
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  const today = new Date();
  const todayEvents = events.filter((event) =>
    isToday(event.timestamp, today),
  );
  const todayEntries = todayEvents.filter(
    (event) => event.type === "Entrada",
  ).length;
  const todayExits = todayEvents.filter((event) => event.type === "Saída").length;
  const updatedTime = lastUpdated
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(lastUpdated)
    : null;
  const metrics = [
    {
      label: "Entradas hoje",
      value: String(todayEntries),
      detail: "Veículos que chegaram hoje",
      accent: "blue",
    },
    {
      label: "Saídas hoje",
      value: String(todayExits),
      detail: "Estadias encerradas hoje",
      accent: "amber",
    },
    {
      label: "No pátio",
      value: String(vehicles.length),
      detail: "Veículos estacionados agora",
      accent: "green",
    },
    {
      label: "Movimentações hoje",
      value: String(todayEntries + todayExits),
      detail: "Entradas e saídas registradas",
      accent: "slate",
    },
  ] as const;
  const filterOptions: { label: string; value: MovementFilter }[] = [
    { label: "Todas", value: "todas" },
    { label: "Entradas", value: "entradas" },
    { label: "Saídas", value: "saidas" },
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
          onClick={() => void refreshMovements()}
          type="button"
        >
          Atualizar movimentações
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
        aria-label="Resumo das movimentações"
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

      <MovementChart movement={chartMovement} />

      <section
        aria-labelledby="movement-list-title"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2
              className="text-sm font-semibold text-slate-900"
              id="movement-list-title"
            >
              Entradas e saídas
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Exibindo {filteredEvents.length} de {events.length} movimentações
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div
              aria-label="Filtrar movimentações por tipo"
              className="flex rounded-lg border border-slate-200 p-1"
              role="group"
            >
              {filterOptions.map((option) => (
                <button
                  aria-pressed={filter === option.value}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    filter === option.value
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                  key={option.value}
                  onClick={() => setFilter(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] uppercase tracking-wide text-slate-400">
                <th className="px-5 py-3 font-medium">Horário</th>
                <th className="px-4 py-3 font-medium">Movimento</th>
                <th className="px-4 py-3 font-medium">Placa</th>
                <th className="px-4 py-3 font-medium">Vaga</th>
                <th className="px-5 py-3 text-right font-medium">Detalhes</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.length > 0 ? (
                filteredEvents.map((event) => (
                  <tr
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70"
                    key={event.id}
                  >
                    <td className="px-5 py-3.5 text-slate-500">{event.time}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          event.type === "Entrada"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {event.type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold tracking-wide text-slate-800">
                      {event.plate}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{event.spot}</td>
                    <td className="px-5 py-3.5 text-right text-slate-500">
                      {event.detail}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-5 py-12 text-center" colSpan={5}>
                    <p className="text-sm font-medium text-slate-600">
                      {search || filter !== "todas"
                        ? "Nenhuma movimentação corresponde aos filtros."
                        : "Nenhuma movimentação registrada."}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      As entradas e saídas aparecerão aqui quando forem registradas.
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

export default MovimentacaoPage;
