import { useState, type FormEvent } from "react";
import KioskTerminal, {
  type KioskPhase,
} from "../components/kiosk/KioskTerminal";
import { estacionamentoApi } from "../services/estacionamento-api";
import {
  listIssuedTickets,
  removeIssuedTicket,
} from "../services/ticket-store";
import type { IssuedTicketLink } from "../services/ticket-store";
import type {
  SaidaResponse,
  VeiculoEstacionado,
} from "../types/estacionamento";
import { formatCurrency } from "../utils/dashboard";

interface AvailableTicket {
  vehicle: VeiculoEstacionado;
  ticketCode: string | null;
}

interface ExitReceipt {
  result: SaidaResponse;
  ticketCode: string | null;
  storageWarning: string | null;
}

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Não foi possível registrar a saída.";
}

function SaidasPage() {
  const [phase, setPhase] = useState<KioskPhase>("ready");
  const [selectedPlate, setSelectedPlate] = useState("");
  const [availableTickets, setAvailableTickets] = useState<AvailableTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [receipt, setReceipt] = useState<ExitReceipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startExit() {
    setError(null);
    setReceipt(null);
    setSelectedPlate("");
    setAvailableTickets([]);
    setTicketsLoading(true);
    setPhase("identifying");

    let savedTickets: IssuedTicketLink[] = [];
    try {
      savedTickets = listIssuedTickets();
    } catch (storageError) {
      setError(messageFromError(storageError));
    }

    try {
      const vehicles = await estacionamentoApi.listarVeiculos();
      setAvailableTickets(
        vehicles.map((vehicle) => ({
          vehicle,
          ticketCode:
            savedTickets.find((ticket) => ticket.placa === vehicle.placa)
              ?.codigo ?? null,
        })),
      );
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setTicketsLoading(false);
    }
  }

  async function completeExit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedPlate = selectedPlate.trim().toUpperCase();

    if (!normalizedPlate) {
      setError("Selecione um ticket disponível.");
      return;
    }

    setError(null);
    const selectedTicket = availableTickets.find(
      (ticket) => ticket.vehicle.placa === normalizedPlate,
    );
    if (!selectedTicket) {
      setError("O ticket selecionado não está mais disponível.");
      return;
    }

    setPhase("submitting");
    try {
      const result = await estacionamentoApi.registrarSaida({
        placa: selectedTicket.vehicle.placa,
      });
      let storageWarning: string | null = null;
      if (selectedTicket.ticketCode) {
        try {
          removeIssuedTicket(selectedTicket.ticketCode);
        } catch (storageError) {
          storageWarning = messageFromError(storageError);
        }
      }
      setAvailableTickets((tickets) =>
        tickets.filter(
          (ticket) => ticket.vehicle.placa !== selectedTicket.vehicle.placa,
        ),
      );
      setReceipt({
        result,
        ticketCode: selectedTicket.ticketCode,
        storageWarning,
      });
      setPhase("complete");
    } catch (requestError) {
      setError(messageFromError(requestError));
      setPhase("identifying");
    }
  }

  const screenContent = (() => {
    if (phase === "ready") {
      return (
        <div className="flex h-full flex-col items-center justify-center text-center">
          <span className="text-[10px] font-bold tracking-[0.2em] text-blue-200">
            ESTACIONAMENTO PÁTIO A1
          </span>
          <p className="mt-5 text-lg font-bold leading-tight text-white sm:text-xl">
            BOA VIAGEM!
          </p>
          <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-blue-100">
            Aperte o botão e passe seu ticket para consultar o valor da estadia.
          </p>
        </div>
      );
    }

    if (phase === "submitting") {
      return (
        <div
          aria-live="polite"
          className="flex h-full flex-col items-center justify-center text-center"
          role="status"
        >
          <span className="size-8 animate-spin rounded-full border-4 border-blue-200 border-t-white" />
          <p className="mt-4 text-sm font-bold text-white">
            LENDO TICKET
          </p>
          <p className="mt-1 text-[11px] text-blue-100">
            Aguarde enquanto finalizamos a saída...
          </p>
        </div>
      );
    }

    if (phase === "complete" && receipt) {
      return (
        <div
          aria-live="polite"
          className="flex h-full flex-col items-center justify-center text-center"
          role="status"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-emerald-400 text-lg font-bold text-emerald-950">
            ✓
          </span>
          <p className="mt-3 text-sm font-extrabold text-white">
            SAÍDA LIBERADA
          </p>
          <p className="mt-1 text-xs text-blue-100">
            Veículo {receipt.result.placa}
          </p>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-wide text-blue-100">
            Valor a pagar
          </p>
          <p className="font-mono text-xl font-bold text-white">
            {formatCurrency(receipt.result.valor)}
          </p>
        </div>
      );
    }

    return (
      <form className="flex h-full flex-col justify-center" onSubmit={completeExit}>
        <span className="text-center text-[10px] font-bold tracking-[0.17em] text-blue-200">
          LEITURA DO TICKET
        </span>
        <label
          className="mt-4 text-xs font-semibold text-white"
          htmlFor="exit-ticket-code"
        >
          Selecione o ticket para passar
        </label>
        <select
          className="mt-2 w-full rounded-md border border-blue-200/50 bg-blue-950/70 px-3 py-3 text-sm font-semibold text-white outline-none focus:border-white focus:ring-2 focus:ring-blue-200/50 disabled:cursor-not-allowed disabled:opacity-60"
          id="exit-ticket-code"
          onChange={(event) => setSelectedPlate(event.currentTarget.value)}
          required
          disabled={ticketsLoading || availableTickets.length === 0}
          value={selectedPlate}
        >
          <option className="text-slate-900" value="">
            {ticketsLoading
              ? "Carregando tickets disponíveis..."
              : availableTickets.length > 0
                ? "Escolha um ticket disponível"
                : "Nenhum ticket disponível"}
          </option>
          {availableTickets.map((ticket) => (
            <option
              className="text-slate-900"
              key={ticket.vehicle.placa}
              value={ticket.vehicle.placa}
            >
              {ticket.ticketCode ?? `Ticket ${ticket.vehicle.placa}`} · Vaga{" "}
              {ticket.vehicle.idVaga} · {ticket.vehicle.horaEntradaFormatada}
            </option>
          ))}
        </select>
        <p className="mt-2 text-center text-[10px] text-blue-100">
          {ticketsLoading
            ? "Buscando veículos estacionados..."
            : availableTickets.length > 0
            ? `${availableTickets.length} ticket(s) aguardando saída.`
            : "Não há veículos estacionados disponíveis para saída."}
        </p>
        {error && (
          <p
            className="mt-3 rounded bg-red-950/60 px-2 py-2 text-center text-[11px] font-medium text-red-100"
            role="alert"
          >
            {error}
          </p>
        )}
        <button
          className="mt-4 rounded-md bg-emerald-400 px-4 py-3 text-xs font-extrabold tracking-wide text-emerald-950 shadow-[0_3px_0_#13804a] transition hover:bg-emerald-300 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          disabled={ticketsLoading || availableTickets.length === 0}
          type="submit"
        >
          PASSAR TICKET SELECIONADO
        </button>
      </form>
    );
  })();

  return (
    <div className="space-y-5">
      <section
        aria-label="Simulação do totem de saída"
        className="grid items-start gap-5 xl:grid-cols-[minmax(330px,0.82fr)_minmax(420px,1.18fr)]"
      >
        <KioskTerminal
          footerText="Confira o valor · Saída do estacionamento"
          onCancel={() => {
            setError(null);
            setSelectedPlate("");
            setPhase("ready");
          }}
          onNewOperation={startExit}
          onStart={startExit}
          operation="saída"
          phase={phase}
          title="Totem de saída"
        >
          {screenContent}
        </KioskTerminal>

        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <svg
                  aria-hidden="true"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                >
                  <path d="M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h4" />
                </svg>
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Simulação de saída
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  Selecione um dos tickets disponíveis. O sistema calcula a
                  permanência, registra a saída e libera a vaga.
                </p>
              </div>
            </div>

            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["01", "Inicie", "Aperte o botão do totem de saída."],
                ["02", "Selecione o ticket", "Escolha na lista de tickets ativos."],
                ["03", "Finalize", "Confira o valor e o comprovante."],
              ].map(([number, title, description]) => (
                <li className="rounded-lg bg-slate-50 p-3" key={number}>
                  <span className="text-[10px] font-bold tracking-widest text-amber-700">
                    ETAPA {number}
                  </span>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {description}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section
            aria-label="Comprovante de saída"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Comprovante de saída
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {receipt
                    ? "Resumo da estadia encerrada."
                    : "O resumo aparecerá após passar o ticket."}
                </p>
              </div>
              {receipt && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                  Saída concluída
                </span>
              )}
            </div>

            {receipt ? (
              <div className="mx-auto mt-5 max-w-md border border-dashed border-slate-300 bg-[#fffdf7] p-5 shadow-sm">
                {receipt.storageWarning && (
                  <p
                    className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                    role="alert"
                  >
                    Saída registrada, mas o ticket não pôde ser removido do
                    navegador: {receipt.storageWarning}
                  </p>
                )}
                <div className="flex items-start justify-between border-b border-dashed border-slate-300 pb-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                      Pátio A1
                    </p>
                    <h3 className="mt-1 text-sm font-black uppercase text-slate-900">
                      Comprovante de saída
                    </h3>
                  </div>
                  <span className="flex size-9 items-center justify-center rounded-md bg-amber-400 text-xs font-black text-slate-950">
                    A1
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-4 py-4">
                  {[
                    ["Placa", receipt.result.placa],
                    ["Vaga", receipt.result.idVaga],
                    ["Entrada", receipt.result.horaEntradaFormatada],
                    ["Saída", receipt.result.horaSaidaFormatada],
                    ["Permanência", receipt.result.permanenciaFormatada],
                    ["Ticket", receipt.ticketCode ?? "Registro ativo"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[10px] uppercase tracking-wide text-slate-500">
                        {label}
                      </dt>
                      <dd className="mt-1 text-sm font-bold text-slate-900">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="border-y border-dashed border-slate-300 py-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">
                    Total da estadia
                  </p>
                  <p className="mt-1 text-2xl font-black text-slate-900">
                    {formatCurrency(receipt.result.valor)}
                  </p>
                </div>
                <div
                  aria-label="Código visual do comprovante"
                  className="mt-3 h-10 border-y border-slate-200"
                  role="img"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(90deg, #1f2937 0 2px, transparent 2px 4px, #1f2937 4px 5px, transparent 5px 8px)",
                  }}
                />
                <p className="mt-2 text-center font-mono text-[9px] tracking-[0.25em] text-slate-500">
                  {receipt.ticketCode ?? receipt.result.placa}
                </p>
                <p className="mt-3 border-t border-dashed border-slate-300 pt-3 text-center text-[10px] text-slate-500">
                  Obrigado pela preferência. Boa viagem!
                </p>
              </div>
            ) : (
              <div className="mt-5 flex min-h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
                  <svg
                    aria-hidden="true"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                  >
                    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6" />
                  </svg>
                </span>
                <p className="mt-3 text-xs font-medium text-slate-600">
                  Aguardando a saída do veículo
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Inicie a operação no totem ao lado.
                </p>
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}

export default SaidasPage;
