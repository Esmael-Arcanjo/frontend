import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { errMsg } from "@/shared/api/client";
import { PageTitle } from "@/shared/components/PageTitle";
import { ErrorState, LoadingState } from "@/shared/components/States";
import { useChatbotApi } from "../hooks/useChatbotApi";
import { Overview } from "../services/api";
import { BASE_PATH } from "../utils/constants";

const Stat = ({ label, value, id }: { label: string; value: string | number; id: string }) => (
  <div className="rounded-xl border border-border bg-card p-5" data-testid={`chatbot-stat-${id}`}>
    <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
    <p className="mt-2 font-display text-3xl font-extrabold">{value}</p>
  </div>
);

export default function DashboardPage() {
  const api = useChatbotApi();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.overview().then(setData).catch((e) => setError(errMsg(e))); }, [api]);
  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;
  const pct = Math.min(100, Math.round((data.month_used / data.month_limit) * 100));
  return (
    <div className="space-y-6" data-testid="chatbot-dashboard">
      <PageTitle title="Painel — Atendimento Chatbot" subtitle="Indicadores reais desta organização."
        actions={<Button asChild className="rounded-full"><Link to={`${BASE_PATH}/bots`} data-testid="chatbot-go-bots">Criar ou editar bots</Link></Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat id="bots" label="Bots" value={data.bots} />
        <Stat id="conversations" label="Conversas (7 dias)" value={data.conversations_7d} />
        <Stat id="waiting" label="Aguardando atendente" value={data.waiting_human} />
        <Stat id="total" label="Conversas no total" value={data.conversations_total} />
        <Stat id="messages" label="Mensagens" value={data.messages_total} />
        <Stat id="resolved" label="Resolvidas pelo bot" value={`${data.resolved_by_bot_pct}%`} />
      </div>
      <div className="rounded-xl border border-border bg-card p-5" data-testid="chatbot-month-usage">
        <div className="flex justify-between text-sm"><span className="font-semibold">Clientes atendidos neste mês</span><span>{data.month_used} / {data.month_limit}</span></div>
        <div className="mt-3 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
        {pct >= 90 && <p className="mt-2 text-xs text-destructive">Você está perto do limite do plano. <Link to="/contratar/chatbot" className="font-semibold underline">Fazer upgrade</Link></p>}
      </div>
    </div>
  );
}
