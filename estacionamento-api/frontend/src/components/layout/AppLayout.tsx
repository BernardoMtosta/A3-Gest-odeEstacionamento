import type { ReactNode } from "react";
import type { AppPage } from "../../types/navigation";

interface AppLayoutProps {
  activePage: AppPage;
  children: ReactNode;
}

const menuItems = [
  { label: "Painel", href: "#painel", icon: "panel", available: true },
  { label: "Mapa de vagas", href: "#mapa-vagas", icon: "map", available: true },
  { label: "Entradas", href: "#entradas", icon: "entry", available: true },
  { label: "Saídas", href: "#saidas", icon: "exit", available: true },
  { label: "Movimentação", href: "#movimentacao", icon: "movement", available: true },
  { label: "Histórico", href: "#historico", icon: "history", available: true },
  { label: "Configurações", href: "#configuracoes", icon: "settings", available: true },
] as const;

type MenuIconName = (typeof menuItems)[number]["icon"];

const activeLabelByPage: Record<AppPage, string> = {
  painel: "Painel",
  "mapa-vagas": "Mapa de vagas",
  entradas: "Entradas",
  saidas: "Saídas",
  movimentacao: "Movimentação",
  historico: "Histórico",
  configuracoes: "Configurações",
};

const iconPaths: Record<MenuIconName, string> = {
  panel: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15",
  entry: "M10 17l5-5-5-5 M15 12H3 M21 4v16",
  exit: "M14 17l-5-5 5-5 M9 12h12 M3 4v16",
  movement: "M4 17l6-6 4 4 6-8 M15 7h5v5",
  history: "M3 12a9 9 0 1 0 2.64-6.36L3 8 M3 3v5h5 M12 7v5l3 2",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 2.94-.08-.03a1.7 1.7 0 0 0-1.84.2l-.07.05h-3.4l-.02-.08a1.7 1.7 0 0 0-1.35-1.28l-.09-.02-1.7-2.94.06-.06a1.7 1.7 0 0 0 .34-1.88l-.03-.08v-3.4l.08-.02a1.7 1.7 0 0 0 1.28-1.35l.02-.09 2.94-1.7.06.06a1.7 1.7 0 0 0 1.88.34l.08-.03h3.4l.02.08a1.7 1.7 0 0 0 1.35 1.28l.09.02 1.7 2.94-.06.06a1.7 1.7 0 0 0-.34 1.88l.03.08v3.4z",
};

function NavigationLink({
  label,
  href,
  icon,
  active = false,
  disabled = false,
}: {
  label: string;
  href: string;
  icon: MenuIconName;
  active?: boolean;
  disabled?: boolean;
}) {
  const classes = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
    active
      ? "bg-amber-400 font-semibold text-slate-950"
      : disabled
        ? "cursor-not-allowed text-slate-500"
        : "text-slate-300 hover:bg-slate-700 hover:text-white"
  }`;

  const content = (
    <>
      <svg
        aria-hidden="true"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
        viewBox="0 0 24 24"
      >
        <path d={iconPaths[icon]} />
      </svg>
      <span>{label}</span>
      {disabled && (
        <span className="ml-auto text-[9px] uppercase tracking-wide text-slate-500">
          Em breve
        </span>
      )}
    </>
  );

  return disabled ? (
    <span aria-disabled="true" className={classes}>
      {content}
    </span>
  ) : (
    <a
      aria-current={active ? "page" : undefined}
      className={classes}
      href={href}
    >
      {content}
    </a>
  );
}

function SidebarNavigation({ activePage }: { activePage: AppPage }) {
  const activeLabel = activeLabelByPage[activePage];

  return (
    <>
      <div className="flex items-center gap-3 px-5 py-6">
        <span className="flex size-9 items-center justify-center rounded-lg bg-amber-400 text-sm font-bold text-slate-950">
          P
        </span>
        <span className="text-sm font-semibold tracking-wide text-white">
          Pátio A1
        </span>
      </div>
      <p className="px-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
        Operação
      </p>
      <nav aria-label="Navegação principal" className="space-y-1 px-3">
        {menuItems.map((item) => (
          <NavigationLink
            active={item.label === activeLabel}
            disabled={!item.available}
            href={item.href}
            icon={item.icon}
            key={item.label}
            label={item.label}
          />
        ))}
      </nav>
      <div className="mt-auto border-t border-slate-700 px-5 py-4 text-xs text-slate-500">
        Sistema de estacionamento
      </div>
    </>
  );
}

function AppLayout({ activePage, children }: AppLayoutProps) {
  const activeLabel = activeLabelByPage[activePage];
  const currentDate = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const pageContent: Record<
    AppPage,
    { title: string; kicker: string; description: string }
  > = {
    painel: {
      title: "Painel do estacionamento",
      kicker: "VISÃO GERAL",
      description: `${currentDate} · Acompanhe a operação e a ocupação do pátio.`,
    },
    "mapa-vagas": {
      title: "Mapa de vagas",
      kicker: "ESTACIONAMENTO",
      description: "Visualização tridimensional do pátio e do status de cada vaga.",
    },
    entradas: {
      title: "Totem de entrada",
      kicker: "SIMULAÇÃO DE ACESSO",
      description: "Simule a chegada de um veículo e a retirada do ticket no totem.",
    },
    saidas: {
      title: "Totem de saída",
      kicker: "SIMULAÇÃO DE SAÍDA",
      description: "Consulte o valor da estadia e finalize a saída do veículo.",
    },
    movimentacao: {
      title: "Movimentação do estacionamento",
      kicker: "OPERAÇÃO",
      description: "Acompanhe as entradas e saídas registradas no pátio.",
    },
    historico: {
      title: "Histórico de estacionamento",
      kicker: "CONSULTAS",
      description: "Consulte os registros de saída, permanência e valores recebidos.",
    },
    configuracoes: {
      title: "Configurações do estacionamento",
      kicker: "ADMINISTRAÇÃO",
      description: "Ajuste o tamanho do pátio e os valores cobrados por estadia.",
    },
  };
  const { title: pageTitle, kicker: pageKicker, description: pageDescription } =
    pageContent[activePage];

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      <aside className="hidden w-60 shrink-0 flex-col bg-[#202329] lg:flex">
        <SidebarNavigation activePage={activePage} />
      </aside>
      <div className="min-w-0 flex-1">
        <div className="bg-[#202329] px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <span className="flex size-8 items-center justify-center rounded-md bg-amber-400 text-slate-950">
              P
            </span>
            Pátio A1
          </div>
          <nav
            aria-label="Navegação principal"
            className="mt-3 flex gap-2 overflow-x-auto pb-1"
          >
            {menuItems
              .filter((item) => item.available)
              .map((item) => (
                <a
                  aria-current={item.label === activeLabel ? "page" : undefined}
                  className={`shrink-0 rounded-md px-3 py-2 text-xs ${
                    item.label === activeLabel
                      ? "bg-amber-400 font-semibold text-slate-950"
                      : "text-slate-300"
                  }`}
                  href={item.href}
                  key={item.label}
                >
                  {item.label}
                </a>
              ))}
          </nav>
        </div>
        <header className="border-b border-slate-200 bg-white">
          <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {pageKicker}
              </p>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                {pageTitle}
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {pageDescription}
              </p>
            </div>
            <div className="flex items-center gap-3 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 sm:self-auto">
              <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                CO
              </span>
              <span className="text-xs font-medium text-slate-700">
                Operador: Carlos
              </span>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
