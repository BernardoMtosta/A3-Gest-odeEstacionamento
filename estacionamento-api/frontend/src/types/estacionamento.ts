export type StatusVaga = "LIVRE" | "OCUPADA" | "MANUTENCAO";

export interface VeiculoEstacionado {
  placa: string;
  idVaga: string;
  horaEntrada: string;
  horaEntradaFormatada: string;
  permanenciaMinutos: number;
  permanenciaFormatada: string;
  valorParcial: number;
}

export interface Vaga {
  id: string;
  fila: string;
  numero: number;
  status: StatusVaga;
  veiculo: VeiculoEstacionado | null;
}

export interface EntradaRequest {
  placa: string;
  dataHora?: string | null;
}

export interface EntradaResponse {
  placa: string;
  idVaga: string;
  horaEntrada: string;
  horaEntradaFormatada: string;
  mensagem: string;
}

export interface SaidaRequest {
  placa: string;
  dataHora?: string | null;
}

export interface SaidaResponse {
  placa: string;
  idVaga: string;
  horaEntrada: string;
  horaEntradaFormatada: string;
  horaSaida: string;
  horaSaidaFormatada: string;
  permanenciaMinutos: number;
  permanenciaFormatada: string;
  valor: number;
  mensagem: string;
}

export interface Relatorio {
  totalVagas: number;
  livres: number;
  ocupadas: number;
  emManutencao: number;
  disponiveis: number;
  taxaOcupacao: number;
  filas: number;
  vagasPorFila: number;
  grade: Vaga[][];
}

export interface Registro {
  placa: string;
  idVaga: string;
  horaEntrada: string;
  horaEntradaFormatada: string;
  horaSaida: string;
  horaSaidaFormatada: string;
  permanenciaMinutos: number;
  permanenciaFormatada: string;
  valor: number;
}

export interface Historico {
  registros: Registro[];
  quantidade: number;
  totalArrecadado: number;
}

export interface Configuracao {
  filas: number;
  vagasPorFila: number;
  totalVagas: number;
  valorPrimeiraHora: number;
  valorHoraAdicional: number;
  formatoDataHora: string;
}

export interface ConfiguracaoRequest {
  filas: number;
  vagasPorFila: number;
  valorPrimeiraHora?: number | null;
  valorHoraAdicional?: number | null;
}

export type CodigoErro =
  | "PLACA_INVALIDA"
  | "DATA_HORA_INVALIDA"
  | "SAIDA_ANTES_DA_ENTRADA"
  | "STATUS_INVALIDO"
  | "VALIDACAO"
  | "CORPO_INVALIDO"
  | "PARAMETRO_INVALIDO"
  | "VEICULO_NAO_ENCONTRADO"
  | "VAGA_NAO_ENCONTRADA"
  | "CAMINHO_NAO_ENCONTRADO"
  | "METODO_NAO_PERMITIDO"
  | "VEICULO_JA_ESTACIONADO"
  | "ESTACIONAMENTO_LOTADO"
  | "VAGA_OCUPADA"
  | "ERRO_INTERNO";

export interface CampoInvalido {
  campo: string;
  mensagem: string;
}

export interface ErroResponse {
  timestamp: string;
  status: number;
  erro: string;
  codigo: CodigoErro | string;
  mensagem: string;
  caminho: string;
  campos: CampoInvalido[] | null;
}
