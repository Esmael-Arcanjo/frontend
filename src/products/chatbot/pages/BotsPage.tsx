import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { errMsg } from "@/shared/api/client";
import { PageTitle } from "@/shared/components/PageTitle";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/States";
import { useChatbotApi } from "../hooks/useChatbotApi";
import { Bot, BotInput } from "../services/api";

const EMPTY: BotInput = { name: "", greeting: "Olá! Como posso ajudar?", fallback: "Não entendi. Digite 'atendente' para falar com uma pessoa.", handoff_keyword: "atendente", color: "#046A4F", status: "active",
  rules: [{ keywords: ["preço", "valor"], reply: "Nossos preços estão em nosso site. Quer falar com um atendente?" }, { keywords: ["horário", "funciona"], reply: "Atendemos de segunda a sexta, das 9h às 18h." }] };
type RuleDraft = { keywords: string; reply: string };

const BotForm = ({ initial, onSave }: { initial: BotInput; onSave: (b: BotInput) => Promise<void> }) => {
  const [b, setB] = useState(initial);
  const [rules, setRules] = useState<RuleDraft[]>(initial.rules.map((r) => ({ keywords: r.keywords.join(", "), reply: r.reply })));
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const clean = rules.map((r) => ({ keywords: r.keywords.split(",").map((k) => k.trim()).filter(Boolean), reply: r.reply.trim() })).filter((r) => r.keywords.length && r.reply);
    try { await onSave({ ...b, rules: clean }); } finally { setBusy(false); }
  };
  const setRule = (i: number, patch: Partial<RuleDraft>) => setRules(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <form onSubmit={submit} className="space-y-4" data-testid="chatbot-bot-form">
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <div className="space-y-2"><Label htmlFor="cb-name">Nome do bot</Label><Input id="cb-name" required minLength={2} value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} data-testid="chatbot-bot-name" /></div>
        <div className="space-y-2"><Label htmlFor="cb-color">Cor</Label><Input id="cb-color" type="color" value={b.color} onChange={(e) => setB({ ...b, color: e.target.value })} data-testid="chatbot-bot-color" /></div>
      </div>
      <div className="space-y-2"><Label htmlFor="cb-greet">Mensagem de boas-vindas</Label><Textarea id="cb-greet" rows={2} value={b.greeting} onChange={(e) => setB({ ...b, greeting: e.target.value })} data-testid="chatbot-bot-greeting" /></div>
      <div className="space-y-2"><Label htmlFor="cb-fall">Quando não entender</Label><Textarea id="cb-fall" rows={2} value={b.fallback} onChange={(e) => setB({ ...b, fallback: e.target.value })} data-testid="chatbot-bot-fallback" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="cb-hand">Palavra para chamar atendente</Label><Input id="cb-hand" required value={b.handoff_keyword} onChange={(e) => setB({ ...b, handoff_keyword: e.target.value })} data-testid="chatbot-bot-handoff" /></div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={b.status === "active"} onChange={(e) => setB({ ...b, status: e.target.checked ? "active" : "paused" })} data-testid="chatbot-bot-active" /> Bot ativo</label>
      </div>
      <div className="space-y-3">
        <Label>Respostas automáticas</Label>
        {rules.map((r, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-border p-3" data-testid={`chatbot-rule-${i}`}>
            <Input placeholder="Palavras-chave separadas por vírgula" value={r.keywords} onChange={(e) => setRule(i, { keywords: e.target.value })} data-testid={`chatbot-rule-keywords-${i}`} />
            <Textarea rows={2} placeholder="Resposta do bot" value={r.reply} onChange={(e) => setRule(i, { reply: e.target.value })} data-testid={`chatbot-rule-reply-${i}`} />
            <Button type="button" variant="ghost" size="sm" onClick={() => setRules(rules.filter((_, j) => j !== i))} data-testid={`chatbot-rule-remove-${i}`}>Remover</Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setRules([...rules, { keywords: "", reply: "" }])} data-testid="chatbot-rule-add"><Plus className="mr-1 h-4 w-4" /> Adicionar resposta</Button>
      </div>
      <Button type="submit" disabled={busy} className="w-full rounded-full" data-testid="chatbot-bot-save">{busy ? "Salvando..." : "Salvar bot"}</Button>
    </form>
  );
};

export default function BotsPage() {
  const api = useChatbotApi();
  const [bots, setBots] = useState<Bot[] | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Bot | "new" | null>(null);
  const load = useCallback(() => api.bots().then(setBots).catch((e) => setError(errMsg(e))), [api]);
  useEffect(() => { load(); }, [load]);
  const save = async (input: BotInput) => {
    try {
      if (editing === "new") await api.createBot(input); else if (editing) await api.updateBot(editing.id, input);
      toast.success("Bot salvo"); setEditing(null); load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (b: Bot) => {
    if (!window.confirm(`Excluir o bot ${b.name}?`)) return;
    try { await api.deleteBot(b.id); toast.success("Bot excluído"); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div className="space-y-6" data-testid="chatbot-bots-page">
      <PageTitle title="Bots e respostas" subtitle="Configure o que o bot responde e quando chamar um atendente."
        actions={<Button className="rounded-full" onClick={() => setEditing("new")} data-testid="chatbot-bot-new"><Plus className="mr-1 h-4 w-4" /> Novo bot</Button>} />
      {error ? <ErrorState message={error} /> : !bots ? <LoadingState /> : !bots.length ? <EmptyState title="Nenhum bot ainda" description="Crie seu primeiro bot para atender no seu site." /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {bots.map((b) => (
            <div key={b.id} className="flex items-start gap-4 rounded-xl border border-border bg-card p-5" data-testid={`chatbot-bot-${b.id}`}>
              <span className="mt-1 h-4 w-4 shrink-0 rounded-full" style={{ background: b.color }} />
              <div className="min-w-0 flex-1"><p className="font-semibold">{b.name}</p><p className="text-xs text-muted-foreground">{b.rules.length} respostas · {b.status === "active" ? "Ativo" : "Pausado"}</p></div>
              <Button variant="ghost" size="icon" onClick={() => setEditing(b)} data-testid={`chatbot-bot-edit-${b.id}`}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => remove(b)} data-testid={`chatbot-bot-delete-${b.id}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          ))}
        </div>
      )}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{editing === "new" ? "Novo bot" : "Editar bot"}</DialogTitle></DialogHeader>
          {editing && <BotForm key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? EMPTY : editing} onSave={save} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
