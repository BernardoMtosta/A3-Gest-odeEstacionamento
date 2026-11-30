import { useEffect, useState } from "react";
import AppLayout from "../components/layout/AppLayout";
import ConfiguracaoPage from "../pages/ConfiguracaoPage";
import DashboardPage from "../pages/DashboardPage";
import EntradasPage from "../pages/EntradasPage";
import HistoricoPage from "../pages/HistoricoPage";
import MapaVagasPage from "../pages/MapaVagasPage";
import MovimentacaoPage from "../pages/MovimentacaoPage";
import SaidasPage from "../pages/SaidasPage";
import type { AppPage } from "../types/navigation";

function getCurrentPage(): AppPage {
  if (window.location.hash === "#mapa-vagas") {
    return "mapa-vagas";
  }
  if (window.location.hash === "#entradas") {
    return "entradas";
  }
  if (window.location.hash === "#historico") {
    return "historico";
  }
  if (window.location.hash === "#configuracoes") {
    return "configuracoes";
  }
  if (window.location.hash === "#movimentacao") {
    return "movimentacao";
  }
  if (window.location.hash === "#saidas") {
    return "saidas";
  }
  return "painel";
}

function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>(getCurrentPage);

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#painel");
    }

    function handleHashChange() {
      setCurrentPage(getCurrentPage());
    }

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  return (
    <AppLayout activePage={currentPage}>
      {currentPage === "mapa-vagas" ? (
        <MapaVagasPage />
      ) : currentPage === "configuracoes" ? (
        <ConfiguracaoPage />
      ) : currentPage === "entradas" ? (
        <EntradasPage />
      ) : currentPage === "historico" ? (
        <HistoricoPage />
      ) : currentPage === "movimentacao" ? (
        <MovimentacaoPage />
      ) : currentPage === "saidas" ? (
        <SaidasPage />
      ) : (
        <DashboardPage />
      )}
    </AppLayout>
  );
}

export default App;
