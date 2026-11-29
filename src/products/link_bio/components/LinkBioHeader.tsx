import { useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import { useAuth } from "@/shared/auth/AuthContext";
import { UserMenu } from "@/shared/components/UserMenu";
import { useLinkBioContext } from "../hooks/useLinkBioContext";
import { BASE_PATH } from "../utils/constants";
import { PageSwitcher } from "./PageSwitcher";

export const LinkBioHeader = ({ onMenu }: { onMenu: () => void }) => {
  const { user } = useAuth();
  const ctx = useLinkBioContext();
  const navigate = useNavigate();
  const onExit = () => navigate("/minha-conta");
  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6" data-testid="link-bio-header">
      <button type="button" onClick={onMenu} className="rounded-md p-2 hover:bg-muted lg:hidden" aria-label="Abrir menu" data-testid="link-bio-menu-toggle">
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
        <span className="shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-white" style={{ background: "#6D28D9" }} data-testid="header-segment">{ctx.segment_name}</span>
        <span className="hidden min-w-0 max-w-[40vw] truncate text-xs text-muted-foreground sm:inline sm:text-sm" data-testid="header-organization"><span className="hidden sm:inline">EMPRESA: </span><b className="text-foreground">{ctx.organization_name}</b></span>
      </div>
      <PageSwitcher />
      <UserMenu basePath={BASE_PATH} name={user?.name || ""} email={user?.email || ""} organization={ctx.organization_name} onExit={onExit} />
    </header>
  );
};
