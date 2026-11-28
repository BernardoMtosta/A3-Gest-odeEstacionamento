import { useCallback, useEffect, useState, type FormEvent } from "react";
import { estacionamentoApi } from "../services/estacionamento-api";
import { clearIssuedTickets } from "../services/ticket-store";
import type { Configuracao } from "../types/estacionamento";
import { formatCurrency } from "../utils/dashboard";

interface ConfigurationForm {
  filas: string;
  vagasPorFila: string;
  valorPrimeiraHora: string;
  valorHoraAdicional: string;
}

function toForm(configuration: Configuracao): ConfigurationForm {
  return {
    filas: String(configuration.filas),
    vagasPorFila: String(configuration.vagasPorFila),
    valorPrimeiraHora: String(configuration.valorPrimeiraHora),
    valorHoraAdicional: String(configuration.valorHoraAdicional),
  };
}

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ocorreu um erro inesperado ao carregar a configuração.";
}

function ConfiguracaoPage() {
  const [configuration, setConfiguration] = useState<Configuracao | null>(null);
  const [form, setForm] = useState<ConfigurationForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");

  const loadConfiguration = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const currentConfiguration = await estacionamentoApi.obterConfiguracao();
      setConfiguration(currentConfiguration);
      setForm(toForm(currentConfiguration));
    } catch (error) {
      setLoadError(messageFromError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConfiguration();
  }, [loadConfiguration]);

  function updateField(field: keyof ConfigurationForm, value: string) {
    setFormError(null);
    setSuccessMessage(null);
    setForm((currentForm) =>
      currentForm ? { ...currentForm, [field]: value } : currentForm,
    );
  }

  function validateForm(): string | null {
    if (!form) {
      return "A configuração ainda não foi carregada.";
    }

    const filas = Number(form.filas);
    const vagasPorFila = Number(form.vagasPorFila);
    const valorPrimeiraHora = Number(form.valorPrimeiraHora);
    const valorHoraAdicional = Number(form.valorHoraAdicional);

    if (!Number.isInteger(filas) || filas < 1 || filas > 26) {
      return "Informe de 1 a 26 filas.";
    }
    if (!Number.isInteger(vagasPorFila) || vagasPorFila < 1 || vagasPorFila > 99) {
      return "Informe de 1 a 99 vagas por fila.";
    }
    if (!Number.isFinite(valorPrimeiraHora) || valorPrimeiraHora < 0) {
      return "O valor da primeira hora deve ser zero ou maior.";
    }
    if (!Number.isFinite(valorHoraAdicional) || valorHoraAdicional < 0) {
      return "O valor da hora adicional deve ser zero ou maior.";
    }
    return null;
  }

  function requestConfigurationChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateForm();
    setFormError(validationError);
    if (validationError) {
      return;
    }
    setAcknowledged(false);
    setConfirmationText("");
    setConfirmationOpen(true);
  }

  async function applyConfiguration() {
    if (!form) {
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const updatedConfiguration = await estacionamentoApi.reconfigurar({
        filas: Number(form.filas),
        vagasPorFila: Number(form.vagasPorFila),
        valorPrimeiraHora: Number(form.valorPrimeiraHora),
        valorHoraAdicional: Number(form.valorHoraAdicional),
      });
      setConfiguration(updatedConfiguration);
      setForm(toForm(updatedConfiguration));
      let success = "Configuração aplicada. O estacionamento foi recriado sem os dados anteriores.";
      try {
        clearIssuedTickets();
      } catch (storageError) {
        success += ` Os tickets guardados neste navegador não foram limpos: ${messageFromError(storageError)}`;
      }
      setSuccessMessage(success);
      setConfirmationOpen(false);
      setAcknowledged(false);
      setConfirmationText("");
    } catch (error) {
      setFormError(messageFromError(error));
      setConfirmationOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const currentTotal =
    form && Number.isInteger(Number(form.filas)) &&
    Number.isInteger(Number(form.vagasPorFila))
      ? Number(form.filas) * Number(form.vagasPorFila)
      : 0;
  const hasChanges =
    configuration !== null &&
    form !== null &&
    (Number(form.filas) !== configuration.filas ||
      Number(form.vagasPorFila) !== configuration.vagasPorFila ||
      Number(form.valorPrimeiraHora) !== configuration.valorPrimeiraHora ||
      Number(form.valorHoraAdicional) !== configuration.valorHoraAdicional);
  const canConfirm =
    acknowledged && confirmationText.trim().toUpperCase() === "RECONFIGURAR";

  if (loading && !configuration) {
    return (
      <div
        aria-live="polite"
        className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-sm"
        role="status"
      >
        Carregando a configuração...
      </div>
    );
  }

  if (!configuration || !form) {
    return (
      <section
        aria-labelledby="configuration-error-title"
        className="rounded-xl border border-red-200 bg-white p-6 shadow-sm"
        role="alert"
      >
        <h2
          className="text-base font-semibold text-slate-900"
          id="configuration-error-title"
        >
          Não foi possível carregar as configurações
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {loadError ?? "A API não retornou os dados da configuração."}
        </p>
        <button
          className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
          onClick={() => void loadConfiguration()}
          type="button"
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Os valores exibidos são lidos da configuração atual da API.
        </p>
        <button
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          disabled={loading || saving}
          onClick={() => void loadConfiguration()}
          type="button"
        >
          Atualizar configuração
        </button>
      </div>

      {loadError && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="alert"
        >
          Não foi possível atualizar os dados. Exibindo a última configuração
          carregada. {loadError}
        </div>
      )}
      {successMessage && (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          {successMessage}
        </div>
      )}
      {formError && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {formError}
        </div>
      )}

      <section
        aria-label="Aviso sobre a reconfiguração"
        className="rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-200 text-lg font-bold text-amber-900">
            !
          </span>
          <div>
            <h2 className="text-sm font-bold text-amber-950">
              Atenção: aplicar alterações reinicia o estacionamento
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              A API recria o estacionamento ao salvar qualquer configuração.
              Isso apaga todas as vagas, veículos estacionados e o histórico,
              inclusive quando a alteração for apenas na tabela de preços.
            </p>
          </div>
        </div>
      </section>

      <form
        className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]"
        onSubmit={requestConfigurationChange}
      >
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Estrutura do estacionamento
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Defina quantas filas e vagas existirão em cada fila.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Filas
                </span>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  max={26}
                  min={1}
                  onChange={(event) => updateField("filas", event.currentTarget.value)}
                  required
                  type="number"
                  value={form.filas}
                />
                <span className="mt-1 block text-[10px] text-slate-400">
                  De 1 a 26 filas (A até Z)
                </span>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Vagas por fila
                </span>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  max={99}
                  min={1}
                  onChange={(event) =>
                    updateField("vagasPorFila", event.currentTarget.value)
                  }
                  required
                  type="number"
                  value={form.vagasPorFila}
                />
                <span className="mt-1 block text-[10px] text-slate-400">
                  De 1 a 99 vagas em cada fila
                </span>
              </label>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
              <span className="text-xs font-medium text-slate-600">
                Total de vagas após reconfigurar
              </span>
              <span className="text-lg font-bold text-slate-900">
                {currentTotal}
              </span>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Tabela de preços
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Valores usados no cálculo da estadia ao registrar uma saída.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Primeira hora (R$)
                </span>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  min={0}
                  onChange={(event) =>
                    updateField("valorPrimeiraHora", event.currentTarget.value)
                  }
                  required
                  step="0.01"
                  type="number"
                  value={form.valorPrimeiraHora}
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Cada hora adicional (R$)
                </span>
                <input
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  min={0}
                  onChange={(event) =>
                    updateField("valorHoraAdicional", event.currentTarget.value)
                  }
                  required
                  step="0.01"
                  type="number"
                  value={form.valorHoraAdicional}
                />
              </label>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-sm font-semibold text-slate-900">
            Configuração atual
          </h2>
          <dl className="mt-4 space-y-3">
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-3">
              <dt className="text-xs text-slate-500">Tamanho</dt>
              <dd className="text-right text-xs font-semibold text-slate-800">
                {configuration.filas} filas · {configuration.vagasPorFila} vagas
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-3">
              <dt className="text-xs text-slate-500">Total</dt>
              <dd className="text-xs font-semibold text-slate-800">
                {configuration.totalVagas} vagas
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-3">
              <dt className="text-xs text-slate-500">Primeira hora</dt>
              <dd className="text-xs font-semibold text-slate-800">
                {formatCurrency(configuration.valorPrimeiraHora)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-3">
              <dt className="text-xs text-slate-500">Hora adicional</dt>
              <dd className="text-xs font-semibold text-slate-800">
                {formatCurrency(configuration.valorHoraAdicional)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-xs text-slate-500">Formato de data</dt>
              <dd className="text-xs font-semibold text-slate-800">
                {configuration.formatoDataHora}
              </dd>
            </div>
          </dl>
          <button
            className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!hasChanges || saving}
            type="submit"
          >
            REVISAR ALTERAÇÕES
          </button>
          {!hasChanges && (
            <p className="mt-2 text-center text-[10px] text-slate-400">
              Altere uma opção para habilitar a reconfiguração.
            </p>
          )}
        </aside>
      </form>

      {confirmationOpen && (
        <div
          aria-labelledby="configuration-confirm-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="alertdialog"
        >
          <section className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-lg font-bold text-red-700">
                !
              </span>
              <div>
                <h2
                  className="text-base font-bold text-slate-900"
                  id="configuration-confirm-title"
                >
                  Confirmar recriação do estacionamento?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Esta ação é irreversível pela interface. Todas as vagas,
                  veículos estacionados e registros do histórico serão apagados.
                </p>
              </div>
            </div>

            <label className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-700">
              <input
                checked={acknowledged}
                className="mt-0.5 size-4 accent-red-600"
                onChange={(event) => setAcknowledged(event.currentTarget.checked)}
                type="checkbox"
              />
              <span>Entendo que os dados atuais do estacionamento serão apagados.</span>
            </label>
            <label className="mt-4 block text-xs font-medium text-slate-700">
              Digite <span className="font-bold">RECONFIGURAR</span> para continuar
              <input
                autoComplete="off"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm uppercase outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                onChange={(event) => setConfirmationText(event.currentTarget.value)}
                value={confirmationText}
              />
            </label>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                disabled={saving}
                onClick={() => setConfirmationOpen(false)}
                type="button"
              >
                Cancelar
              </button>
              <button
                className="rounded-lg bg-red-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!canConfirm || saving}
                onClick={() => void applyConfiguration()}
                type="button"
              >
                {saving ? "RECONFIGURANDO..." : "CONFIRMAR E APAGAR DADOS"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default ConfiguracaoPage;
