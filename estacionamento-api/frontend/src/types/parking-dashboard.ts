import type {
  Historico,
  Relatorio,
  VeiculoEstacionado,
} from "./estacionamento";

export interface DashboardData {
  relatorio: Relatorio;
  historico: Historico;
  veiculos: VeiculoEstacionado[];
}

export interface RecentEntry {
  time: string;
  plate: string;
  spot: string;
  timestamp: string;
}

export interface HourlyMovement {
  hour: string;
  entries: number;
  exits: number;
}
