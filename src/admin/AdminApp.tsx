import { useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3, CalendarClock, ChevronLeft, Gift, Link2, LogOut, MessageCircle, Settings, Users, Wallet,
} from "lucide-react";
import { useAuth } from "@/shared/auth/AuthContext";
import { LoadingState } from "@/shared/components/States";
import OverviewPage from "./pages/OverviewPage";
import UsersPage from "./pages/UsersPage";
import SubscriptionsPage from "./pages/SubscriptionsPage";
import GrantPage from "./pages/GrantPage";
import RevenuePage from "./pages/RevenuePage";
import SupportAgentsPage from "./pages/SupportAgentsPage";
import SupportWhatsAppPage from "./pages/SupportWhatsAppPage";

const NAV = [
  { to: "", label: "Visão geral", icon: BarChart3, id: "overview" },
  { to: "usuarios", label: "Clientes", icon: Users, id: "users" },
  { to: "atendimento", label: "Equipe de atendimento", icon: MessageCircle, id: "support" },
  { to: "assinaturas", label: "Assinaturas e prazos", icon: CalendarClock, id: "subscriptions" },
  { to: "liberar-plano", label: "Liberar plano grátis", icon: Gift, id: "grant" },
  { to: "faturamento", label: "Faturamento", icon: Wallet, id: "revenue" },
];

const PANELS = [
  { id: "overview", label: "Visão geral", icon: BarChart3, items: [NAV[0]] },
  { id: "management", label: "Gestão", icon: Users, items: [NAV[1], NAV[2]] },
  { id: "finance", label: "Financeiro", icon: Wallet, items: [NAV[3], NAV[4], NAV[5]] },
];

export default function AdminApp() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [activePanel, setActivePanel] = useState<string | null>(() =>
    location.pathname.startsWith("/admin/configuracoes") ? "profile" : null,
  );
  const nameParts = user?.name.trim().split(/\s+/).filter(Boolean) ?? [];
  const initials =
    nameParts.length > 0
      ? nameParts.slice(0, 2).map((part) => part[0]).join("").toUpperCase()
      : "?";
  const exitAdmin = async () => {
    await logout();
    navigate("/", { replace: true });
  };
  const currentPage = NAV.find((item) =>
    item.to ? location.pathname === `/admin/${item.to}` : location.pathname === "/admin" || location.pathname === "/admin/",
  );
  const currentPanel = PANELS.find((panel) => panel.items.some((item) => item.id === currentPage?.id));

  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/entrar?next=/admin" replace />;
  if (!user.is_admin) return <Navigate to="/minha-conta" replace />;
  return (
    <div className="flex min-h-screen w-full flex-col bg-background md:flex-row" data-testid="admin-app">
      <aside className="z-40 flex h-16 w-full shrink-0 items-center border-b border-[#303234] bg-[#202122] px-2 md:fixed md:inset-y-0 md:left-0 md:h-screen md:w-[72px] md:flex-col md:border-b-0 md:border-r md:px-0 md:py-3">
        <nav className="flex items-center gap-1 overflow-x-auto md:flex-col md:overflow-visible" aria-label="Seções administrativas">
          {PANELS.map((panel) => {
            const selected = currentPanel?.id === panel.id;
            const expanded = activePanel === panel.id;
            return (
              <button
                key={panel.id}
                type="button"
                title={panel.label}
                aria-label={panel.label}
                aria-expanded={expanded}
                onClick={() => setActivePanel(panel.id)}
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors ${
                  expanded || selected ? "bg-[#f3f4f6] text-[#202122]" : "text-[#a5a7aa] hover:bg-[#303234] hover:text-white"
                }`}
                data-testid={`admin-panel-${panel.id}`}
              >
                <panel.icon className="h-[21px] w-[21px]" />
              </button>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-0 md:mt-auto md:w-full md:justify-center md:flex-col">
          <button
            type="button"
            title="Perfil e configurações"
            aria-label="Abrir perfil e configurações"
            aria-expanded={activePanel === "profile"}
            onClick={() => setActivePanel("profile")}
            className={`grid h-10 w-10 place-items-center rounded-full text-xs font-bold transition-colors ${
              activePanel === "profile" ? "bg-[#f3f4f6] text-[#202122]" : "bg-[#d6d3d1] text-[#292524] hover:ring-2 hover:ring-white/40"
            }`}
            data-testid="admin-profile"
          >
            {initials}
          </button>
        </div>
      </aside>

      {activePanel && (
        <aside
          className="fixed inset-x-0 bottom-0 top-16 z-30 flex w-full flex-col border-r border-border bg-card shadow-xl md:inset-y-0 md:left-[72px] md:top-0 md:w-[280px]"
          aria-label={activePanel === "profile" ? "Perfil e configurações" : "Menu administrativo"}
          data-testid="admin-secondary-sidebar"
        >
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
            <div className="flex items-center gap-3">
              {activePanel === "profile" ? <Settings className="h-5 w-5 text-muted-foreground" /> : null}
              <h2 className="font-semibold">
                {activePanel === "profile" ? "Perfil e configurações" : PANELS.find((panel) => panel.id === activePanel)?.label}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              aria-label="Fechar menu"
              data-testid="admin-secondary-sidebar-close"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </header>

          {activePanel === "profile" ? (
            <div className="flex flex-1 flex-col p-4">
              <div className="mb-5 flex items-center gap-3 rounded-xl bg-muted/60 p-4" data-testid="admin-profile-details">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-primary">Administrador</p>
                </div>
              </div>
              <NavLink
                to="/admin/configuracoes/whatsapp"
                className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                  isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
                }`}
                data-testid="admin-profile-whatsapp"
              >
                <Link2 className="h-4 w-4" />
                WhatsApp da empresa
              </NavLink>
              <div className="mt-auto border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => void exitAdmin()}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-destructive hover:bg-destructive/10"
                  data-testid="admin-logout"
                >
                  <LogOut className="h-4 w-4" />
                  Sair do painel
                </button>
              </div>
            </div>
          ) : (
            <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Opções da seção">
              {PANELS.find((panel) => panel.id === activePanel)?.items.map((item) => (
                <NavLink
                  key={item.id}
                  to={`/admin${item.to ? `/${item.to}` : ""}`}
                  end={!item.to}
                  className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                    isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
                  }`}
                  data-testid={`admin-nav-${item.id}`}
                >
                  <item.icon className="h-[18px] w-[18px]" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}
        </aside>
      )}

      <main className={`min-w-0 flex-1 p-4 sm:p-8 transition-[margin] ${activePanel ? "md:ml-[352px]" : "md:ml-[72px]"}`}>
        <Routes>
          <Route index element={<OverviewPage />} />
          <Route path="usuarios" element={<UsersPage />} />
          <Route path="atendimento" element={<SupportAgentsPage />} />
          <Route path="configuracoes/whatsapp" element={<SupportWhatsAppPage />} />
          <Route path="assinaturas" element={<SubscriptionsPage />} />
          <Route path="liberar-plano" element={<GrantPage />} />
          <Route path="faturamento" element={<RevenuePage />} />
        </Routes>
      </main>
    </div>
  );
}
