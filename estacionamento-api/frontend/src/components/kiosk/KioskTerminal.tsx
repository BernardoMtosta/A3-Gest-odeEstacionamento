import type { ReactNode } from "react";

export type KioskPhase = "ready" | "identifying" | "submitting" | "complete";
export type KioskOperation = "entrada" | "saída";

interface KioskTerminalProps {
  children: ReactNode;
  operation: KioskOperation;
  phase: KioskPhase;
  onCancel: () => void;
  onNewOperation: () => void;
  onStart: () => void;
  title: string;
  footerText: string;
}

function KioskTerminal({
  children,
  operation,
  phase,
  onCancel,
  onNewOperation,
  onStart,
  title,
  footerText,
}: KioskTerminalProps) {
  return (
    <div className="relative flex justify-center overflow-hidden rounded-2xl border border-slate-200 bg-[#e9eaec] px-4 py-6 shadow-sm sm:px-8 sm:py-8">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            "linear-gradient(90deg, transparent 49.8%, #d8dadd 50%, transparent 50.2%), linear-gradient(#d8dadd 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 38px",
        }}
      />
      <div className="relative w-full max-w-[340px] rounded-[28px] border-[7px] border-[#a71919] bg-[#e52525] p-3 shadow-[0_18px_32px_rgba(15,23,42,0.28)] sm:border-[9px] sm:p-4">
        <div className="mb-3 flex items-center justify-between px-1 text-[9px] font-bold uppercase tracking-[0.16em] text-red-950/80">
          <span>{title}</span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-300 shadow-[0_0_8px_#86efac]" />
            Online
          </span>
        </div>
        <div className="rounded-xl border-[5px] border-[#17191d] bg-[#101216] p-3 shadow-inner sm:p-4">
          <div className="mb-2 flex items-center justify-between text-[8px] font-semibold uppercase tracking-widest text-slate-400">
            <span>LCD colorido</span>
            <span>PÁTIO A1</span>
          </div>
          <div className="min-h-[255px] rounded-md border-2 border-blue-300/70 bg-gradient-to-br from-blue-700 via-blue-800 to-blue-950 p-4 shadow-[inset_0_0_22px_rgba(147,197,253,0.32)] sm:min-h-[280px]">
            {children}
          </div>
          <div className="mx-auto mt-4 h-2.5 w-[78%] rounded-full border border-slate-600 bg-black shadow-inner" />
          <p className="mt-1 text-center text-[8px] font-medium uppercase tracking-[0.15em] text-slate-500">
            Comprovante
          </p>
        </div>
        <div className="mt-4 rounded-md bg-[#ffd429] px-3 py-2 text-center text-xs font-black uppercase tracking-[0.14em] text-slate-900 shadow-[0_3px_0_#b58e00]">
          Estacionamento
        </div>
        <div className="mt-4 rounded-md border border-blue-300/20 bg-blue-800 px-3 py-2 text-center text-[9px] font-semibold uppercase tracking-wide text-blue-50 shadow-inner">
          {footerText}
        </div>
        {phase === "ready" ? (
          <button
            className="mx-auto mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-4 border-red-300 bg-red-600 px-4 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_#741010] transition hover:bg-red-500 active:translate-y-1 active:shadow-none"
            onClick={onStart}
            type="button"
          >
            <span className="size-2.5 rounded-full bg-white shadow-[0_0_7px_white]" />
            Iniciar {operation}
          </button>
        ) : phase === "complete" ? (
          <button
            className="mx-auto mt-4 block min-h-11 w-full rounded-full border-4 border-red-300 bg-red-600 px-4 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_#741010] transition hover:bg-red-500 active:translate-y-1 active:shadow-none"
            onClick={onNewOperation}
            type="button"
          >
            Nova {operation}
          </button>
        ) : (
          <button
            className="mx-auto mt-4 block min-h-11 w-full rounded-full border-4 border-red-300 bg-red-600 px-4 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_#741010] transition hover:bg-red-500 active:translate-y-1 active:shadow-none disabled:cursor-wait disabled:opacity-60"
            disabled={phase === "submitting"}
            onClick={onCancel}
            type="button"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}

export default KioskTerminal;
