import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Send } from "lucide-react";
import { api, errMsg } from "@/shared/api/client";

type Msg = { id: string; sender: "visitor" | "bot" | "agent"; text: string };
const sessionKey = (botId: string) => `leamse_chat_${botId}`;
const newSession = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export default function ChatWidgetPage() {
  const { botId = "" } = useParams();
  const B = `/api/v1/public/chatbot/${botId}`;
  const [cfg, setCfg] = useState<{ name: string; greeting: string; color: string } | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const session = useRef("");
  if (!session.current) {
    session.current = localStorage.getItem(sessionKey(botId)) || newSession();
    localStorage.setItem(sessionKey(botId), session.current);
  }
  const poll = useCallback(() => api.get(`${B}/messages`, { params: { session_id: session.current } }).then((r) => setMsgs(r.data.messages)).catch(() => undefined), [B]);
  useEffect(() => {
    api.get(`${B}/config`).then((r) => setCfg(r.data)).catch((e) => setError(errMsg(e)));
    poll();
    const t = setInterval(poll, 4000);
    return () => clearInterval(t);
  }, [B, poll]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length]);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    try { const r = await api.post(`${B}/messages`, { session_id: session.current, text: t }); setMsgs((m) => [...m, ...r.data.messages]); }
    catch (err) { setError(errMsg(err)); }
  };
  if (error && !cfg) return <div className="grid h-screen place-items-center p-6 text-center text-sm" data-testid="chat-widget-error">{error}</div>;
  if (!cfg) return null;
  return (
    <div className="flex h-screen w-full flex-col bg-white" data-testid="chat-widget">
      <div className="px-4 py-3 font-semibold text-white" style={{ background: cfg.color }} data-testid="chat-widget-title">{cfg.name}</div>
      <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-4">
        {cfg.greeting && <div className="max-w-[85%] rounded-2xl bg-white px-4 py-2 text-sm shadow-sm">{cfg.greeting}</div>}
        {msgs.map((m) => (
          <div key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm shadow-sm ${m.sender === "visitor" ? "ml-auto text-white" : "bg-white"}`} style={m.sender === "visitor" ? { background: cfg.color } : undefined} data-testid={`chat-widget-msg-${m.sender}`}>
            {m.sender === "agent" && <p className="text-[10px] font-bold uppercase opacity-60">Atendente</p>}
            <p className="whitespace-pre-line">{m.text}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      {error && <p className="px-4 text-xs text-red-600">{error}</p>}
      <form onSubmit={send} className="flex gap-2 border-t p-3">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Digite sua mensagem" className="h-10 flex-1 rounded-full border px-4 text-sm outline-none focus:ring-2" data-testid="chat-widget-input" />
        <button type="submit" className="grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: cfg.color }} aria-label="Enviar" data-testid="chat-widget-send"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
