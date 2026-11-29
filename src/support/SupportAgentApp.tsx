import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Navigate, NavLink, useNavigate } from "react-router-dom";
import { ChevronLeft, LogOut, MessageCircle, Search, Send, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, BACKEND_URL, errMsg } from "@/shared/api/client";
import { useAuth } from "@/shared/auth/AuthContext";
import { LoadingState } from "@/shared/components/States";
import { PageTitle } from "@/shared/components/PageTitle";

type Thread = { id: string; source: string; name: string; last_message: string; updated_at: string };
type Message = { id: string; sender: string; text: string; created_at: string; agent_name?: string };

export default function SupportAgentApp() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const presenceErrorShown = useRef(false);

  const loadThreads = useCallback(async () => {
    try {
      const { data } = await api.get("/api/v1/support-chat/inbox");
      setThreads(data.items);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const setAvailability = useCallback(async (online: boolean) => {
    try {
      await api.post("/api/v1/support-chat/availability", null, { params: { online } });
      if (online) presenceErrorShown.current = false;
    } catch (error) {
      if (!presenceErrorShown.current) toast.error(errMsg(error));
      presenceErrorShown.current = true;
    }
  }, []);

  useEffect(() => {
    if (!user?.is_support_agent) return;
    void setAvailability(true);
    const heartbeat = window.setInterval(() => {
      void setAvailability(true);
    }, 20000);
    const inboxRefresh = window.setInterval(() => void loadThreads(), 4000);
    void loadThreads();
    return () => {
      window.clearInterval(heartbeat);
      window.clearInterval(inboxRefresh);
      void setAvailability(false);
    };
  }, [loadThreads, setAvailability, user?.is_support_agent]);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    const loadMessages = async () => {
      try {
        const { data } = await api.get(`/api/v1/support-chat/inbox/${active}`);
        if (alive) setMessages(data.items);
      } catch (error) {
        if (alive) toast.error(errMsg(error));
      }
    };
    void loadMessages();
    const timer = window.setInterval(() => void loadMessages(), 3000);
    const backend = new URL(BACKEND_URL || window.location.origin);
    backend.protocol = backend.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(`${backend.origin}/api/v1/support-chat/ws/${active}`);
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as Message;
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    };
    const heartbeat = window.setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) socket.send("ping");
    }, 15000);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.clearInterval(heartbeat);
      socket.close();
    };
  }, [active]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || !active) return;
    setText("");
    try {
      await api.post(`/api/v1/support-chat/inbox/${active}/messages`, { text: value });
      await loadThreads();
    } catch (error) {
      setText(value);
      toast.error(errMsg(error));
    }
  };

  const exit = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/entrar?next=/atendimento" replace />;
  if (!user.is_support_agent) return <Navigate to={user.is_admin ? "/admin" : "/minha-conta"} replace />;

  const visibleThreads = threads.filter((thread) =>
    `${thread.name} ${thread.last_message} ${thread.source}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const activeThread = threads.find((thread) => thread.id === active);
  const initials = user.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";

  return (
    <div className="flex h-dvh min-h-0 w-full flex-col overflow-hidden bg-background md:flex-row" data-testid="support-agent-dashboard">
      <aside className="z-40 flex h-16 w-full shrink-0 items-center border-b border-[#303234] bg-[#202122] px-2 md:fixed md:inset-y-0 md:left-0 md:h-screen md:w-[72px] md:flex-col md:border-b-0 md:border-r md:px-0 md:py-3">
        <nav className="flex items-center gap-1 md:flex-col" aria-label="Seções de atendimento">
          <button
            type="button"
            title="Bate-papo"
            aria-label="Bate-papo"
            aria-expanded={activePanel === "chat"}
            onClick={() => setActivePanel("chat")}
            className={`grid h-11 w-11 place-items-center rounded-xl transition-colors ${
              activePanel === "chat" ? "bg-[#f3f4f6] text-[#202122]" : "text-[#a5a7aa] hover:bg-[#303234] hover:text-white"
            }`}
            data-testid="support-agent-panel-chat"
          >
            <MessageCircle className="h-[21px] w-[21px]" />
          </button>
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-0 md:mt-auto md:w-full md:justify-center md:flex-col">
          <button
            type="button"
            title="Perfil"
            aria-label="Abrir perfil"
            aria-expanded={activePanel === "profile"}
            onClick={() => setActivePanel("profile")}
            className={`grid h-10 w-10 place-items-center rounded-full text-xs font-bold transition-colors ${
              activePanel === "profile" ? "bg-[#f3f4f6] text-[#202122]" : "bg-[#d6d3d1] text-[#292524] hover:ring-2 hover:ring-white/40"
            }`}
            data-testid="support-agent-profile"
          >
            {initials}
          </button>
        </div>
      </aside>

      {activePanel && (
        <aside
          className="fixed inset-x-0 bottom-0 top-16 z-30 flex w-full flex-col border-r border-border bg-card shadow-xl md:inset-y-0 md:left-[72px] md:top-0 md:w-[280px]"
          aria-label={activePanel === "profile" ? "Perfil do atendente" : "Menu de atendimento"}
          data-testid="support-agent-secondary-sidebar"
        >
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
            <div className="flex items-center gap-3">
              {activePanel === "profile" && <Settings className="h-5 w-5 text-muted-foreground" />}
              <h2 className="font-semibold">{activePanel === "profile" ? "Perfil" : "Atendimento"}</h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              aria-label="Voltar e fechar menu"
              data-testid="support-agent-secondary-sidebar-close"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </header>

          {activePanel === "profile" ? (
            <div className="flex flex-1 flex-col p-4">
              <div className="mb-5 flex items-center gap-3 rounded-xl bg-muted/60 p-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{initials}</div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-primary">Atendimento LEAMSE</p>
                </div>
              </div>
              <div className="mt-auto border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => void exit()}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-destructive hover:bg-destructive/10"
                  data-testid="support-agent-logout"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </button>
              </div>
            </div>
          ) : (
            <nav className="flex-1 space-y-1 p-3" aria-label="Opções de atendimento">
              <NavLink
                to="/atendimento"
                end
                className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                  isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
                }`}
                data-testid="support-agent-nav-chat"
              >
                <MessageCircle className="h-[18px] w-[18px]" />
                Bate-papo
              </NavLink>
            </nav>
          )}
        </aside>
      )}

      <main className={`flex h-[calc(100dvh-4rem)] min-h-0 flex-1 flex-col overflow-hidden p-4 transition-[margin] sm:p-8 md:h-dvh ${activePanel ? "md:ml-[352px]" : "md:ml-[72px]"}`}>
        <div className="shrink-0">
          <PageTitle title="Bate-papo" subtitle="Atenda conversas do site e do WhatsApp em um só lugar." />
        </div>
        <div className="mt-4 grid min-h-0 flex-1 gap-4 overflow-hidden lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className={`${active ? "hidden lg:flex" : "flex"} min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card`} aria-label="Lista de conversas">
            <div className="border-b border-border p-3">
              <label className="flex items-center gap-2 rounded-lg bg-muted px-3">
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <Input value={search} onChange={(event) => setSearch(event.target.value)}
                  placeholder="Pesquisar conversas" aria-label="Pesquisar conversas"
                  className="h-10 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0" />
              </label>
            </div>
            <div className="flex-1 overflow-y-auto">
              {loadingThreads && <p className="p-4 text-sm text-muted-foreground">Carregando conversas...</p>}
              {!loadingThreads && !visibleThreads.length && (
                <p className="p-4 text-sm text-muted-foreground">{search ? "Nenhuma conversa encontrada." : "Ainda não há conversas."}</p>
              )}
              {visibleThreads.map((thread) => (
                <button key={thread.id} type="button" onClick={() => { setActive(thread.id); setMessages([]); }}
                  className={`flex min-h-[76px] w-full items-center gap-3 border-b border-border px-4 text-left transition-colors hover:bg-muted/70 ${active === thread.id ? "bg-secondary" : ""}`}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                    {thread.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{thread.name}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{new Date(thread.updated_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">{thread.source === "whatsapp" ? "WhatsApp · " : "Site · "}{thread.last_message}</span>
                  </span>
                </button>
              ))}
            </div>
          </aside>

          <section className={`${active ? "flex" : "hidden lg:flex"} min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card`} aria-label="Conversa selecionada">
            {!activeThread ? (
              <div className="m-auto max-w-md px-6 text-center text-muted-foreground">
                <MessageCircle className="mx-auto mb-3 h-9 w-9" />
                <p>Selecione uma conversa para visualizar e responder.</p>
              </div>
            ) : (
              <>
                <header className="flex h-[68px] shrink-0 items-center gap-3 border-b border-border px-4">
                  <button type="button" onClick={() => setActive("")} className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted lg:hidden" aria-label="Voltar às conversas">
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-semibold">
                    {activeThread.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold">{activeThread.name}</h2>
                    <p className="text-xs text-muted-foreground">{activeThread.source === "whatsapp" ? "WhatsApp" : "Chat pelo site"}</p>
                  </div>
                </header>
                <div className="flex-1 space-y-3 overflow-y-auto bg-surface p-4 sm:px-8">
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.sender === "agent" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${message.sender === "agent" ? "bg-primary text-primary-foreground" : "bg-card"}`}>
                        {message.agent_name && <p className="mb-1 text-[10px] font-semibold opacity-70">{message.agent_name}</p>}
                        <p className="whitespace-pre-wrap">{message.text}</p>
                        <p className="mt-1 text-right text-[10px] opacity-60">{new Date(message.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={send} className="flex shrink-0 items-center gap-2 border-t border-border p-3">
                  <Input value={text} onChange={(event) => setText(event.target.value)} placeholder="Digite uma mensagem"
                    aria-label="Mensagem" />
                  <Button type="submit" disabled={!text.trim()} aria-label="Enviar mensagem" className="h-10 w-10 shrink-0 rounded-full p-0">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
