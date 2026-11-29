import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTitle } from "@/shared/components/PageTitle";
import { LoadingState, ErrorState } from "@/shared/components/States";
import { errMsg } from "@/shared/api/client";
import { marketingApi, overviewPath } from "../services/api";
import { useMarketingContext } from "../hooks/useMarketingContext";

const LABELS: Record<string, string> = {"marketing_campaigns": "Campanhas", "marketing_contacts": "Contatos", "marketing_automations": "Automações", "marketing_metrics": "Métricas"};
type Campaign = { id: string; name: string; channel: string; budget_cents: number; status: string };

export default function DashboardPage() {
  const ctx = useMarketingContext();
  const [data, setData] = useState<{ counts: Record<string, number> } | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState("email");
  const [budget, setBudget] = useState("0");
  const [error, setError] = useState("");
  const api = useMemo(() => marketingApi(ctx.organization_id), [ctx.organization_id]);
  const loadCampaigns = useCallback(() => api.get("/api/v1/marketing/campaigns").then((r) => setCampaigns(r.data.items)).catch((e) => setError(errMsg(e))), [api]);
  useEffect(() => {
    api.get(overviewPath).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
    loadCampaigns();
  }, [api, loadCampaigns]);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    try {
      await api.post("/api/v1/marketing/campaigns", { name: name.trim(), channel, budget_cents: Number(budget) * 100, status: "draft" });
      setName(""); setBudget("0"); toast.success("Campanha criada"); await loadCampaigns();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (campaign: Campaign) => {
    if (!window.confirm(`Excluir a campanha "${campaign.name}"?`)) return;
    try { await api.delete(`/api/v1/marketing/campaigns/${campaign.id}`); toast.success("Campanha excluída"); await loadCampaigns(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;
  return (
    <div className="space-y-6">
      <PageTitle title="Painel — Marketing Digital" subtitle="Indicadores reais desta organização." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(data.counts).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border bg-card p-5" data-testid={`marketing-count-${k}`}>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{LABELS[k] || k}</p>
            <p className="mt-2 font-display text-3xl font-extrabold">{v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <form onSubmit={create} className="rounded-xl border border-border bg-card p-5 space-y-4">
              <h2 className="font-display font-bold">Nova campanha</h2>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da campanha" data-testid="marketing-campaign-name" />
              <Input value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="Canal" data-testid="marketing-campaign-channel" />
              <Input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Orçamento (R$)" data-testid="marketing-campaign-budget" />
              <Button type="submit" className="w-full rounded-full" data-testid="marketing-campaign-create"><Plus className="mr-2 h-4 w-4" />Criar campanha</Button>
            </form>
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 font-display font-bold">Campanhas cadastradas</h2>
              {campaigns.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma campanha cadastrada.</p> : (
                <div className="divide-y divide-border">{campaigns.map((campaign) => (
                  <div key={campaign.id} className="flex items-center justify-between py-3" data-testid={`marketing-campaign-${campaign.id}`}>
                    <div><p className="font-semibold">{campaign.name}</p><p className="text-xs text-muted-foreground">{campaign.channel} · R$ {(campaign.budget_cents / 100).toFixed(2)} · {campaign.status}</p></div>
                    <Button variant="ghost" size="icon" onClick={() => remove(campaign)} title="Excluir" data-testid={`marketing-campaign-delete-${campaign.id}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                ))}</div>
              )}
            </div>
          </div>
    </div>
  );
}
