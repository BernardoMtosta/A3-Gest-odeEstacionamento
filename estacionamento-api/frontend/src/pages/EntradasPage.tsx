import { useState, type FormEvent } from "react";
import KioskTerminal, {
  type KioskPhase,
} from "../components/kiosk/KioskTerminal";
import { estacionamentoApi } from "../services/estacionamento-api";
import { saveIssuedTicket } from "../services/ticket-store";
import type { EntradaResponse } from "../types/estacionamento";

interface IssuedTicket {
  entry: EntradaResponse;
  code: string;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Não foi possível registrar a entrada.";
}

function EntradasPage() {
  const [phase, setPhase] = useState<KioskPhase>("ready");
  const [plate, setPlate] = useState("");
  const [ticket, setTicket] = useState<IssuedTicket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ticketWarning, setTicketWarning] = useState<string | null>(null);

  function startEntry() {
    setError(null);
    setTicketWarning(null);
    setTicket(null);
    setPlate("");
    setPhase("identifying");
  }

  async function issueTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedPlate = plate.replace(/[^a-z0-9]/gi, "").toUpperCase();

    if (normalizedPlate.length !== 7) {
      setError("Informe uma placa válida com 7 caracteres.");
      return;
    }

    setError(null);
    setPhase("submitting");
    try {
      const entry = await estacionamentoApi.registrarEntrada({
        placa: normalizedPlate,
      });
      const code = `A1-${Date.now().toString().slice(-6)}`;
      setTicket({ entry, code });
      try {
        saveIssuedTicket({
          codigo: code,
          placa: entry.placa,
          idVaga: entry.idVaga,
          horaEntradaFormatada: entry.horaEntradaFormatada,
        });
      } catch (storageError) {
        setTicketWarning(
          `${errorMessage(storageError)} Este ticket não poderá ser usado na saída neste navegador.`,
        );
      }
      setPhase("complete");
    } catch (requestError) {
      setError(errorMessage(requestError));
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
            BEM-VINDO!
          </p>
          <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-blue-100">
            Aperte o botão para iniciar sua entrada e retirar o ticket.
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
          <p className="mt-4 text-sm font-bold text-white">REGISTRANDO ENTRADA</p>
          <p className="mt-1 text-[11px] text-blue-100">
            Aguarde enquanto o ticket é emitido...
          </p>
        </div>
      );
    }

    if (phase === "complete" && ticket) {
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
            RETIRE SEU TICKET
          </p>
          <p className="mt-1 text-xs text-blue-100">
            Veículo {ticket.entry.placa}
          </p>
          <p className="mt-1 text-xs text-blue-100">
            Vaga {ticket.entry.idVaga}
          </p>
          <p className="mt-3 rounded bg-blue-950/50 px-3 py-1 font-mono text-[10px] tracking-widest text-blue-100">
            {ticket.code}
          </p>
        </div>
      );
    }

    return (
      <form className="flex h-full flex-col justify-center" onSubmit={issueTicket}>
        <span className="text-center text-[10px] font-bold tracking-[0.17em] text-blue-200">
          IDENTIFICAÇÃO DO VEÍCULO
        </span>
        <label
          className="mt-4 text-xs font-semibold text-white"
          htmlFor="vehicle-plate"
        >
          Digite a placa
        </label>
        <input
          autoComplete="off"
          autoFocus
          className="mt-2 w-full rounded-md border border-blue-200/50 bg-blue-950/70 px-3 py-3 text-center font-mono text-lg font-bold uppercase tracking-[0.16em] text-white outline-none placeholder:text-blue-200/50 focus:border-white focus:ring-2 focus:ring-blue-200/50"
          id="vehicle-plate"
          maxLength={7}
          onChange={(event) =>
            setPlate(
              event.currentTarget.value
                .replace(/[^a-z0-9]/gi, "")
                .toUpperCase()
                .slice(0, 7),
            )
          }
          placeholder="ABC1D23"
          required
          value={plate}
        />
        <p className="mt-2 text-center text-[10px] text-blue-100">
          Exemplo: ABC1D23 ou ABC1234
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
          className="mt-4 rounded-md bg-emerald-400 px-4 py-3 text-xs font-extrabold tracking-wide text-emerald-950 shadow-[0_3px_0_#13804a] transition hover:bg-emerald-300 active:translate-y-0.5 active:shadow-none"
          type="submit"
        >
          CONFIRMAR E RETIRAR TICKET
        </button>
      </form>
    );
  })();

  return (
    <div className="space-y-5">
      <section
        aria-label="Simulação do totem de entrada"
        className="grid items-start gap-5 xl:grid-cols-[minmax(330px,0.82fr)_minmax(420px,1.18fr)]"
      >
        <KioskTerminal
          footerText="Guarde seu ticket · Pagamento na saída"
          onCancel={() => {
            setError(null);
            setPlate("");
            setPhase("ready");
          }}
          onNewOperation={startEntry}
          onStart={startEntry}
          operation="entrada"
          phase={phase}
          title="Totem de entrada"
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
                  Simulação de entrada
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  O totem registra o veículo no estacionamento, reserva uma vaga
                  livre e emite o comprovante de entrada.
                </p>
              </div>
            </div>

            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["01", "Inicie", "Aperte o botão vermelho do totem."],
                ["02", "Identifique", "Informe a placa do veículo."],
                ["03", "Retire", "Guarde o ticket com a vaga e o horário."],
              ].map(([number, title, description]) => (
                <li
                  className="rounded-lg bg-slate-50 p-3"
                  key={number}
                >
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
            aria-label="Ticket emitido"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Ticket de entrada
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {ticket
                    ? "Retire e guarde este comprovante."
                    : "O comprovante aparecerá aqui após a entrada."}
                </p>
              </div>
              {ticket && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                  Emitido
                </span>
              )}
            </div>

            {ticketWarning && (
              <p
                className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                role="alert"
              >
                {ticketWarning}
              </p>
            )}

            {ticket ? (
              <div className="mx-auto mt-5 max-w-md border border-dashed border-slate-300 bg-[#fffdf7] p-5 shadow-sm">
                <div className="flex items-start justify-between border-b border-dashed border-slate-300 pb-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                      Pátio A1
                    </p>
                    <h3 className="mt-1 text-sm font-black uppercase text-slate-900">
                      Ticket de entrada
                    </h3>
                  </div>
                  <span className="flex size-9 items-center justify-center rounded-md bg-amber-400 text-xs font-black text-slate-950">
                    A1
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-4 py-4">
                  {[
                    ["Placa", ticket.entry.placa],
                    ["Vaga", ticket.entry.idVaga],
                    ["Entrada", ticket.entry.horaEntradaFormatada],
                    ["Ticket", ticket.code],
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
                <div
                  aria-label={`Código visual do ticket ${ticket.code}`}
                  className="h-10 border-y border-slate-200"
                  role="img"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(90deg, #1f2937 0 2px, transparent 2px 4px, #1f2937 4px 5px, transparent 5px 8px)",
                  }}
                />
                <p className="mt-2 text-center font-mono text-[9px] tracking-[0.25em] text-slate-500">
                  {ticket.code}
                </p>
                <p className="mt-3 border-t border-dashed border-slate-300 pt-3 text-center text-[10px] text-slate-500">
                  Passe este ticket no totem de saída para finalizar sua estadia.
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
                  Aguardando a retirada do ticket
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Inicie uma entrada no totem ao lado.
                </p>
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}

export default EntradasPage;
