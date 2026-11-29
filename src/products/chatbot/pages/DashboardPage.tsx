import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTitle } from "@/shared/components/PageTitle";
import { LoadingState, ErrorState } from "@/shared/components/States";
import { errMsg } from "@/shared/api/client";
import { chatbotApi, overviewPath } from "../services/api";
import { useChatbotContext } from "../hooks/useChatbotContext";

const LABELS: Record<string, string> = {"chatbot_bots": "Bots", "chatbot_conversations": "Conversas", "chatbot_messages": "Mensagens", "chatbot_channels": "Canais"};
type Bot = { id: string; name: string; channel: string; status: string };

export default function DashboardPage() {
  const ctx = useChatbotContext();
  const [data, setData] = useState<{ counts: Record<string, number> } | null>(null);
  const [bots, setBots] = useState<Bot[]>([]);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState("site");
  const [error, setError] = useState("");
  const api = useMemo(() => chatbotApi(ctx.organization_id), [ctx.organization_id]);
  const loadBots = useCallback(() => api.get("/api/v1/chatbot/bots").then((r) => setBots(r.data.items)).catch((e) => setError(errMsg(e))), [api]);
  useEffect(() => {
    api.get(overviewPath).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
    loadBots();
  }, [api, loadBots]);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    try {
      await api.post("/api/v1/chatbot/bots", { name: name.trim(), channel, status: "active" });
      setName("");
      toast.success("Bot criado");
      await loadBots();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (bot: Bot) => {
    if (!window.confirm(`Excluir o bot "${bot.name}"?`)) return;
    try { await api.delete(`/api/v1/chatbot/bots/${bot.id}`); toast.success("Bot excluído"); await loadBots(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;
  return (
    <div className="space-y-6">
      <PageTitle title="Painel — Atendimento Chatbot" subtitle="Indicadores reais desta organização." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(data.counts).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border bg-card p-5" data-testid={`chatbot-count-${k}`}>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{LABELS[k] || k}</p>
            <p className="mt-2 font-display text-3xl font-extrabold">{v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <form onSubmit={create} className="rounded-xl border border-border bg-card p-5 space-y-4">
              <h2 className="font-display font-bold">Novo bot</h2>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do bot" data-testid="chatbot-bot-name" />
              <Input value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="Canal" data-testid="chatbot-bot-channel" />
              <Button type="submit" className="w-full rounded-full" data-testid="chatbot-bot-create"><Plus className="mr-2 h-4 w-4" />Criar bot</Button>
            </form>
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 font-display font-bold">Bots cadastrados</h2>
              {bots.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum bot cadastrado.</p> : (
                <div className="divide-y divide-border">{bots.map((bot) => (
                  <div key={bot.id} className="flex items-center justify-between py-3" data-testid={`chatbot-bot-${bot.id}`}>
                    <div><p className="font-semibold">{bot.name}</p><p className="text-xs text-muted-foreground">{bot.channel} · {bot.status}</p></div>
                    <Button variant="ghost" size="icon" onClick={() => remove(bot)} title="Excluir" data-testid={`chatbot-bot-delete-${bot.id}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                ))}</div>
              )}
            </div>
          </div>
    </div>
  );
}
