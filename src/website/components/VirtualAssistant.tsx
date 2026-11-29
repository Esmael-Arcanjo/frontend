import { FormEvent, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MessageCircle, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, BACKEND_URL, errMsg } from "@/shared/api/client";
import { useAuth } from "@/shared/auth/AuthContext";

type Agent = { id: string; name: string; photo: string | null; online: boolean };
type Message = { id: string; sender: string; text: string; created_at: string; agent_name?: string };
type ChatSession = { id: string; token: string };
const STORAGE_KEY = "leamse_support_chat";
const photoUrl = (path: string) => new URL(path, BACKEND_URL || window.location.origin).toString();

export const VirtualAssistant = () => {
  const { user, loading: authLoading } = useAuth();
  const [open, setOpen] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [chat, setChat] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    let active = true;
    const loadAgents = async () => {
      try {
        const { data } = await api.get("/api/v1/support-chat/agents");
        if (active) setAgents(data.items);
      } catch (error) {
        if (active) toast.error(errMsg(error));
      }
    };
    void loadAgents();
    const timer = window.setInterval(() => void loadAgents(), 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [open]);

  useEffect(() => {
    if (!open || chat || authLoading) return;
    let active = true;
    const start = async () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          let previous: ChatSession | null = null;
          try { previous = JSON.parse(stored) as ChatSession; } catch { localStorage.removeItem(STORAGE_KEY); }
          if (previous) {
            try {
              await api.get(`/api/v1/support-chat/conversations/${previous.id}/messages`, { headers: { "X-Chat-Token": previous.token } });
              if (active) setChat(previous);
              return;
            } catch (error) {
              const status = (error as { response?: { status?: number } }).response?.status;
              if (status !== 404) throw error;
              localStorage.removeItem(STORAGE_KEY);
            }
          }
        }
        const { data } = await api.post("/api/v1/support-chat/conversations");
        const session = data as ChatSession;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
        if (active) setChat(session);
      } catch (error) {
        if (active) toast.error(errMsg(error));
      }
    };
    void start();
    return () => { active = false; };
  }, [authLoading, chat, open]);

  useEffect(() => {
    if (!open || !chat || !user || user.is_admin || user.is_support_agent || user.account_type === "staff") return;
    api.post(
      `/api/v1/support-chat/conversations/${chat.id}/identify`,
      null,
      { headers: { "X-Chat-Token": chat.token } },
    ).catch((error: unknown) => toast.error(errMsg(error)));
  }, [chat, open, user]);

  useEffect(() => {
    if (!open || !chat) return;
    let active = true;
    const loadMessages = async () => {
      try {
        const { data } = await api.get(`/api/v1/support-chat/conversations/${chat.id}/messages`, { headers: { "X-Chat-Token": chat.token } });
        if (active) setMessages(data.items);
      } catch (error) {
        if (active) toast.error(errMsg(error));
      }
    };
    void loadMessages();
    const timer = window.setInterval(() => void loadMessages(), 3000);
    const backend = new URL(BACKEND_URL || window.location.origin);
    backend.protocol = backend.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(`${backend.origin}/api/v1/support-chat/ws/${chat.id}`, [`leamse-chat.${chat.token}`]);
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as Message;
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    };
    const heartbeat = window.setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) socket.send("ping");
    }, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.clearInterval(heartbeat);
      socket.close();
    };
  }, [chat, open]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  if ((location.pathname === "/minha-conta" && new URLSearchParams(location.search).has("product")) ||
    location.pathname.startsWith("/admin") || location.pathname.startsWith("/atendimento")) return null;

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || !chat) return;
    setText("");
    try {
      await api.post(`/api/v1/support-chat/conversations/${chat.id}/messages`, { text: value }, { headers: { "X-Chat-Token": chat.token } });
    } catch (error) {
      setText(value);
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-3" data-testid="virtual-assistant">
      {open && (
        <section id="virtual-assistant-panel" aria-label="Bate-papo LEAMSE"
          className="flex h-[min(34rem,calc(100dvh-7rem))] w-[min(23rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
          data-testid="virtual-assistant-panel">
          <div className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-foreground/15"><MessageCircle className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Bate-papo LEAMSE</p>
              <p className="text-xs text-primary-foreground/80">{agents.length ? "Assistentes online" : "Nossa equipe responderá assim que estiver online"}</p>
            </div>
            <div className="flex items-start gap-1">
              {agents.slice(0, 3).map((agent) => (
                <span key={agent.id} title={agent.name} className="flex w-10 flex-col items-center gap-0.5">
                  <span className="h-7 w-7 overflow-hidden rounded-full border-2 border-primary bg-card text-center text-xs leading-[24px] text-foreground">
                    {agent.photo ? <img src={photoUrl(agent.photo)} alt={agent.name} className="h-full w-full object-cover" /> : agent.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-full truncate text-[9px] leading-3 text-primary-foreground/90">
                    {agent.name.trim().split(/\s+/)[0]}
                  </span>
                </span>
              ))}
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Fechar bate-papo"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-primary-foreground/15" data-testid="virtual-assistant-close">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4" aria-live="polite">
            {!chat && <p className="text-center text-sm text-muted-foreground">Conectando ao atendimento...</p>}
            {messages.map((message) => (
              <div key={message.id} className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${message.sender === "visitor" ? "ml-auto bg-primary text-primary-foreground" : "bg-card shadow-sm"}`}>
                {message.agent_name && <p className="mb-1 text-[10px] font-semibold opacity-70">{message.agent_name}</p>}
                <p className="whitespace-pre-wrap">{message.text}</p>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-border p-3">
            <Input value={text} onChange={(event) => setText(event.target.value)} placeholder="Escreva sua mensagem..." aria-label="Mensagem" data-testid="virtual-assistant-message" />
            <Button type="submit" disabled={!chat || !text.trim()} aria-label="Enviar mensagem" data-testid="virtual-assistant-send"><Send className="h-4 w-4" /></Button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Fechar bate-papo" : "Abrir bate-papo com a LEAMSE"}
        aria-expanded={open} aria-controls="virtual-assistant-panel"
        className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        data-testid="virtual-assistant-toggle">
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
    </div>
  );
};
