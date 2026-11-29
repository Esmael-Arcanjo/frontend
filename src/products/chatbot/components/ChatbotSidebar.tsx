import { NavLink } from "react-router-dom";
import { Bot, Code2, LayoutDashboard, MessagesSquare, Workflow } from "lucide-react";
import { ProductSidebarProfile } from "@/shared/components/ProductSidebarProfile";
import { BASE_PATH, PRODUCT_NAME } from "../utils/constants";
import type { NavItem } from "../types";

const NAV: NavItem[] = [
  { label: "Painel", to: "", icon: LayoutDashboard, testId: "chatbot-nav-dashboard" },
  { label: "Bots e respostas", to: "/bots", icon: Workflow, testId: "chatbot-nav-bots" },
  { label: "Conversas", to: "/conversas", icon: MessagesSquare, testId: "chatbot-nav-conversations" },
  { label: "Instalar no site", to: "/instalar", icon: Code2, testId: "chatbot-nav-install" }
];

export const ChatbotSidebar = ({ onNavigate }: { onNavigate?: () => void }) => (
  <aside className="flex h-full w-16 shrink-0 flex-col border-r border-border bg-[hsl(var(--sidebar))]" data-testid="chatbot-sidebar">
    <div className="flex h-16 w-full items-center justify-center border-b border-border">
      <span className="grid h-9 w-9 place-items-center rounded-lg text-white" style={{ background: "#0E7490" }}>
        <Bot className="h-5 w-5" />
      </span>
      <div className="sr-only">
        <p className="font-display text-sm font-extrabold">Atendimento Chatbot</p>
        <p className="text-[11px] uppercase tracking-widest text-muted-foreground">LEAMSE</p>
      </div>
    </div>
    <nav className="scrollbar-none w-full flex-1 space-y-2 overflow-y-auto p-2">
      {NAV.map((item) => (
        <NavLink key={item.to} to={`${BASE_PATH}${item.to}`} end={item.to === ""} onClick={onNavigate} data-testid={item.testId}
          title={item.label}
          aria-label={item.label}
          className={({ isActive }) => `mx-auto flex h-11 w-11 items-center justify-center rounded-lg p-0 transition-colors ${isActive ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
          <item.icon className="h-5 w-5" />
          <span className="sr-only">{item.label}</span>
        </NavLink>
      ))}
    </nav>
    <ProductSidebarProfile basePath={BASE_PATH} />
    <p className="sr-only">{PRODUCT_NAME} · v1</p>
  </aside>
);
