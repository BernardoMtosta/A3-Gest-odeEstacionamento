/**
 * Cliente HTTP da API do Estacionamento.
 *
 * O contrato tipado da API está em `src/types/estacionamento.ts`.
 *
 *   import { estacionamentoApi } from "../services/estacionamento-api";
 *   const relatorio = await estacionamentoApi.obterRelatorio();
 */

export const API_BASE_URL = "http://localhost:8080";

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

import type {
  CampoInvalido,
  CodigoErro,
  Configuracao,
  ConfiguracaoRequest,
  EntradaRequest,
  EntradaResponse,
  ErroResponse,
  Historico,
  Relatorio,
  SaidaRequest,
  SaidaResponse,
  StatusVaga,
  Vaga,
  VeiculoEstacionado,
} from "../types/estacionamento";

/** Lançado em qualquer resposta com status fora da faixa 2xx. */
export class EstacionamentoApiError extends Error {
  readonly status: number;
  readonly codigo: CodigoErro | string;
  readonly campos: CampoInvalido[] | null;

  constructor(erro: ErroResponse) {
    super(erro.mensagem);
    this.name = "EstacionamentoApiError";
    this.status = erro.status;
    this.codigo = erro.codigo;
    this.campos = erro.campos ?? null;
  }
}

/* ------------------------------------------------------------------ */
/* Cliente                                                             */
/* ------------------------------------------------------------------ */

async function requisitar<T>(caminho: string, init?: RequestInit): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${API_BASE_URL}${caminho}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch (erro) {
    if (erro instanceof TypeError) {
      throw new Error(
        `Não foi possível conectar à API em ${API_BASE_URL}. Verifique se o backend está em execução.`,
      );
    }
    throw erro;
  }

  if (!resposta.ok) {
    let corpo: ErroResponse;
    try {
      corpo = (await resposta.json()) as ErroResponse;
    } catch {
      corpo = {
        timestamp: new Date().toISOString(),
        status: resposta.status,
        erro: resposta.statusText,
        codigo: "ERRO_INTERNO",
        mensagem: `Falha na comunicação com a API (HTTP ${resposta.status}).`,
        caminho,
        campos: null,
      };
    }
    throw new EstacionamentoApiError(corpo);
  }

  if (resposta.status === 204) {
    return undefined as T;
  }
  return (await resposta.json()) as T;
}

export const estacionamentoApi = {
  /** POST /api/entradas — registra a entrada e ocupa a primeira vaga livre. */
  registrarEntrada(dados: EntradaRequest): Promise<EntradaResponse> {
    return requisitar<EntradaResponse>("/api/entradas", {
      method: "POST",
      body: JSON.stringify(dados),
    });
  },

  /** POST /api/saidas — registra a saída, libera a vaga e devolve o valor. */
  registrarSaida(dados: SaidaRequest): Promise<SaidaResponse> {
    return requisitar<SaidaResponse>("/api/saidas", {
      method: "POST",
      body: JSON.stringify(dados),
    });
  },

  /** GET /api/veiculos/{placa} */
  buscarVeiculo(placa: string): Promise<VeiculoEstacionado> {
    return requisitar<VeiculoEstacionado>(`/api/veiculos/${encodeURIComponent(placa)}`);
  },

  /** GET /api/veiculos */
  listarVeiculos(): Promise<VeiculoEstacionado[]> {
    return requisitar<VeiculoEstacionado[]>("/api/veiculos");
  },

  /** GET /api/vagas — opcionalmente filtrando por status. */
  listarVagas(status?: StatusVaga): Promise<Vaga[]> {
    const query = status ? `?status=${status}` : "";
    return requisitar<Vaga[]>(`/api/vagas${query}`);
  },

  /** GET /api/vagas/{idVaga} */
  buscarVaga(idVaga: string): Promise<Vaga> {
    return requisitar<Vaga>(`/api/vagas/${encodeURIComponent(idVaga)}`);
  },

  /**
   * PATCH /api/vagas/{idVaga}/manutencao
   * Sem o segundo argumento, alterna o estado atual.
   */
  definirManutencao(idVaga: string, emManutencao?: boolean): Promise<Vaga> {
    return requisitar<Vaga>(`/api/vagas/${encodeURIComponent(idVaga)}/manutencao`, {
      method: "PATCH",
      body: emManutencao === undefined ? undefined : JSON.stringify({ emManutencao }),
    });
  },

  /** GET /api/relatorio — totais e mapa das vagas. */
  obterRelatorio(): Promise<Relatorio> {
    return requisitar<Relatorio>("/api/relatorio");
  },

  /** GET /api/historico */
  obterHistorico(): Promise<Historico> {
    return requisitar<Historico>("/api/historico");
  },

  /** GET /api/configuracao */
  obterConfiguracao(): Promise<Configuracao> {
    return requisitar<Configuracao>("/api/configuracao");
  },

  /** PUT /api/configuracao — recria o estacionamento e apaga tudo. */
  reconfigurar(dados: ConfiguracaoRequest): Promise<Configuracao> {
    return requisitar<Configuracao>("/api/configuracao", {
      method: "PUT",
      body: JSON.stringify(dados),
    });
  },
};
