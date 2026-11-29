import { Link } from "react-router-dom";
import { Bell, HelpCircle, LogOut, MonitorSmartphone, Settings, ShieldCheck, User } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ITEMS = [
  { label: "Meu Perfil", to: "perfil", icon: User, id: "profile" },
  { label: "Configurações", to: "configuracoes", icon: Settings, id: "settings" },
  { label: "Segurança", to: "seguranca", icon: ShieldCheck, id: "security" },
  { label: "Sessões Ativas", to: "sessoes", icon: MonitorSmartphone, id: "sessions" },
  { label: "Notificações", to: "notificacoes", icon: Bell, id: "notifications" },
  { label: "Ajuda e Suporte", to: "ajuda", icon: HelpCircle, id: "help" },
];

const initials = (name: string) => name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

type Props = { basePath: string; name: string; email: string; organization: string; onExit: () => void; compact?: boolean };

export const UserMenu = ({ basePath, name, email, organization, onExit, compact = false }: Props) => (
  <div className={`flex min-w-0 shrink-0 items-center gap-3 ${compact ? "w-full justify-center" : "ml-auto"}`}>
  {!compact && <span className="max-w-[28vw] truncate text-sm font-semibold sm:max-w-[220px]" data-testid="header-greeting">Olá, {name.split(" ")[0]}!</span>}
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className={`grid shrink-0 place-items-center rounded-full bg-foreground font-display text-sm font-bold text-background ring-offset-2 transition-shadow hover:ring-2 hover:ring-[color:var(--product)] ${compact ? "h-9 w-9" : "h-10 w-10"}`} aria-label="Abrir menu do usuário" data-testid={compact ? "product-sidebar-profile" : "user-avatar-button"}>
        {initials(name) || "?"}
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align={compact ? "start" : "end"} side={compact ? "right" : undefined} sideOffset={compact ? 8 : 4} className="w-64">
      <DropdownMenuLabel>
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs font-normal text-muted-foreground">{email}</p>
        {organization && <p className="mt-1 truncate text-xs font-normal text-muted-foreground md:hidden">EMPRESA: {organization}</p>}
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      {ITEMS.map((item) => (
        <DropdownMenuItem key={item.id} asChild>
          <Link to={`${basePath}/${item.to}`} className="cursor-pointer" data-testid={`user-menu-${item.id}`}>
            <item.icon className="mr-2 h-4 w-4" /> {item.label}
          </Link>
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onExit} className="mt-1 cursor-pointer bg-primary text-primary-foreground focus:bg-primary focus:text-primary-foreground data-[highlighted]:bg-primary data-[highlighted]:text-primary-foreground" data-testid="user-menu-account">
        <LogOut className="mr-2 h-4 w-4" /> Sair
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
  </div>
);
