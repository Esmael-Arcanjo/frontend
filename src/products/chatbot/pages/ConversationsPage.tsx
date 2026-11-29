import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errMsg } from "@/shared/api/client";
import { PageTitle } from "@/shared/components/PageTitle";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/States";
import { useChatbotApi } from "../hooks/useChatbotApi";
import { ChatMessage, Conversation } from "../services/api";

const MODES: Record<string, string> = { bot: "Bot", human: "Atendente", closed: "Encerrada" };
const time = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const Thread = ({ id, onChange }: { id: string; onChange: () => void }) => {
  const api = useChatbotApi();
  const [data, setData] = useState<{ conversation: Conversation; messages: ChatMessage[] } | null>(null);
  const [text, setText] = useState("");
  const load = useCallback(() => api.conversation(id).then(setData).catch((e) => toast.error(errMsg(e))), [api, id]);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    try { await api.reply(id, text.trim()); setText(""); load(); onChange(); } catch (err) { toast.error(errMsg(err)); }
  };
  const mode = async (m: string) => { try { await api.setMode(id, m); load(); onChange(); } catch (err) { toast.error(errMsg(err)); } };
  if (!data) return <LoadingState />;
  return (
    <div className="flex h-[65vh] flex-col rounded-xl border border-border bg-card" data-testid="chatbot-thread">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
        <p className="flex-1 font-semibold">{data.conversation.visitor_name || "Visitante"} <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs" data-testid="chatbot-thread-mode">{MODES[data.conversation.mode]}</span></p>
        {data.conversation.mode !== "bot" && <Button size="sm" variant="outline" onClick={() => mode("bot")} data-testid="chatbot-mode-bot">Devolver ao bot</Button>}
        {data.conversation.mode !== "closed" && <Button size="sm" variant="outline" onClick={() => mode("closed")} data-testid="chatbot-mode-close">Encerrar</Button>}
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto bg-surface p-4">
        {data.messages.map((m) => (
          <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.sender === "visitor" ? "bg-card" : m.sender === "agent" ? "ml-auto bg-primary text-primary-foreground" : "ml-auto bg-secondary"}`} data-testid={`chatbot-msg-${m.id}`}>
            <p className="text-[10px] font-bold uppercase opacity-60">{m.sender === "visitor" ? "Cliente" : m.sender === "agent" ? "Você" : "Bot"}</p>
            <p className="whitespace-pre-line">{m.text}</p><p className="mt-1 text-[10px] opacity-60">{time(m.at)}</p>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-border p-3">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Responder como atendente" data-testid="chatbot-reply-input" />
        <Button type="submit" className="rounded-full" data-testid="chatbot-reply-send"><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );
};

export default function ConversationsPage() {
  const api = useChatbotApi();
  const [mode, setMode] = useState("");
  const [items, setItems] = useState<Conversation[] | null>(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState("");
  const load = useCallback(() => api.conversations(mode).then(setItems).catch((e) => setError(errMsg(e))), [api, mode]);
  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);
  return (
    <div className="space-y-6" data-testid="chatbot-conversations-page">
      <PageTitle title="Conversas" subtitle="Acompanhe o bot e assuma quando o cliente pedir um atendente." />
      <div className="flex flex-wrap gap-2">
        {[["", "Todas"], ["human", "Aguardando atendente"], ["bot", "Com o bot"], ["closed", "Encerradas"]].map(([k, l]) => (
          <Button key={k} size="sm" variant={mode === k ? "default" : "outline"} className="rounded-full" onClick={() => setMode(k)} data-testid={`chatbot-filter-${k || "all"}`}>{l}</Button>
        ))}
      </div>
      {error ? <ErrorState message={error} /> : !items ? <LoadingState /> : !items.length ? <EmptyState title="Nenhuma conversa" description="Instale o widget no seu site para começar a receber clientes." /> : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="space-y-1 rounded-xl border border-border bg-card p-2">
            {items.map((c) => (
              <button key={c.id} type="button" onClick={() => setActive(c.id)} className={`block w-full rounded-lg p-3 text-left ${active === c.id ? "bg-secondary" : "hover:bg-muted"}`} data-testid={`chatbot-conv-${c.id}`}>
                <p className="flex justify-between text-sm font-semibold"><span className="truncate">{c.visitor_name || "Visitante"}</span>{c.unread > 0 && <span className="rounded-full bg-accent px-2 text-[10px] text-accent-foreground">{c.unread}</span>}</p>
                <p className="truncate text-xs text-muted-foreground">{MODES[c.mode]} · {c.bot_name} · {c.last_text}</p>
              </button>
            ))}
          </div>
          {active ? <Thread key={active} id={active} onChange={load} /> : <EmptyState title="Selecione uma conversa" description="Escolha uma conversa para ver e responder." />}
        </div>
      )}
    </div>
  );
}
