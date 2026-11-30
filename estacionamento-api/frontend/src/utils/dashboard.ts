import type {
  Historico,
  VeiculoEstacionado,
} from "../types/estacionamento";
import type { HourlyMovement, RecentEntry } from "../types/parking-dashboard";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function formatAverageStay(vehicles: VeiculoEstacionado[]): string {
  if (vehicles.length === 0) {
    return "—";
  }

  const averageMinutes = Math.round(
    vehicles.reduce((total, vehicle) => total + vehicle.permanenciaMinutos, 0) /
      vehicles.length,
  );
  const hours = Math.floor(averageMinutes / 60);
  const minutes = averageMinutes % 60;
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `${days}d ${hours % 24}h`;
  }

  return `${hours}h ${minutes}min`;
}

export function getRecentEntries(
  vehicles: VeiculoEstacionado[],
  history: Historico,
): RecentEntry[] {
  const entries = [
    ...vehicles.map((vehicle) => ({
      time: vehicle.horaEntradaFormatada,
      plate: vehicle.placa,
      spot: vehicle.idVaga,
      timestamp: vehicle.horaEntrada,
    })),
    ...history.registros.map((record) => ({
      time: record.horaEntradaFormatada,
      plate: record.placa,
      spot: record.idVaga,
      timestamp: record.horaEntrada,
    })),
  ];

  return entries
    .filter((entry) => !Number.isNaN(new Date(entry.timestamp).getTime()))
    .sort(
      (first, second) =>
        new Date(second.timestamp).getTime() -
        new Date(first.timestamp).getTime(),
    )
    .slice(0, 5);
}

export function getHourlyMovement(
  vehicles: VeiculoEstacionado[],
  history: Historico,
  now = new Date(),
): HourlyMovement[] {
  const startHour = 0;
  const bins: HourlyMovement[] = Array.from({ length: 12 }, (_, index) => ({
    hour: `${String(startHour + index * 2).padStart(2, "0")}h`,
    entries: 0,
    exits: 0,
  }));
  const todayEvents = [
    ...vehicles.map((vehicle) => ({
      timestamp: vehicle.horaEntrada,
      type: "entry" as const,
    })),
    ...history.registros.flatMap((record) => [
      { timestamp: record.horaEntrada, type: "entry" as const },
      { timestamp: record.horaSaida, type: "exit" as const },
    ]),
  ];

  todayEvents.forEach((event) => {
    const date = new Date(event.timestamp);
    if (
      Number.isNaN(date.getTime()) ||
      date.getFullYear() !== now.getFullYear() ||
      date.getMonth() !== now.getMonth() ||
      date.getDate() !== now.getDate() ||
      date.getHours() < startHour ||
      date.getHours() >= startHour + bins.length * 2
    ) {
      return;
    }

    const bin = bins[Math.floor((date.getHours() - startHour) / 2)];
    if (event.type === "entry") {
      bin.entries += 1;
    } else {
      bin.exits += 1;
    }
  });

  return bins;
}
