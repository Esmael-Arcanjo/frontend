import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { ImagePlus, KeyRound, Mail, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, BACKEND_URL, errMsg } from "@/shared/api/client";
import { PasswordInput } from "@/shared/components/PasswordInput";
import { LoadingState } from "@/shared/components/States";

type Agent = { id: string; name: string; email: string; photo: string | null; online: boolean; active: boolean };
const photoUrl = (path: string) => new URL(path, BACKEND_URL || window.location.origin).toString();

export default function SupportAgentsManagement() {
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [passwordAgent, setPasswordAgent] = useState<Agent | null>(null);
  const [passwordForm, setPasswordForm] = useState({ password: "", confirmPassword: "" });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadAgents = useCallback(async () => {
    try {
      const { data } = await api.get("/api/v1/admin/support-agents");
      setAgents(data.items);
    } catch (error) {
      toast.error(errMsg(error));
    }
  }, []);

  useEffect(() => {
    void loadAgents();
    const timer = window.setInterval(() => void loadAgents(), 15000);
    return () => window.clearInterval(timer);
  }, [loadAgents]);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("As senhas não conferem.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/api/v1/admin/support-agents", {
        name: form.name,
        email: form.email,
        password: form.password,
      });
      setForm({ name: "", email: "", password: "", confirmPassword: "" });
      toast.success("Conta criada. O atendente já pode entrar com o e-mail e a senha definida.");
      await loadAgents();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  const uploadPhoto = async (agent: Agent, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1_000_000) {
      toast.error("Escolha uma foto JPEG, PNG ou WebP de até 1 MB.");
      event.target.value = "";
      return;
    }
    const image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Foto inválida"));
      reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
      reader.readAsDataURL(file);
    }).catch((error: unknown) => { toast.error(errMsg(error)); return ""; });
    if (!image) return;
    try {
      await api.put(`/api/v1/admin/support-agents/${agent.id}/photo`, { image });
      toast.success("Foto atualizada.");
      await loadAgents();
    } catch (error) {
      toast.error(errMsg(error));
    }
    event.target.value = "";
  };

  const deactivate = async (agent: Agent) => {
    if (!window.confirm(`Desativar a conta de ${agent.name}?`)) return;
    try {
      await api.delete(`/api/v1/admin/support-agents/${agent.id}`);
      toast.success("Atendente desativado.");
      await loadAgents();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const setAgentPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!passwordAgent) return;
    if (passwordForm.password !== passwordForm.confirmPassword) {
      toast.error("As senhas não conferem.");
      return;
    }
    setPasswordBusy(true);
    try {
      await api.put(`/api/v1/admin/support-agents/${passwordAgent.id}/password`, {
        password: passwordForm.password,
      });
      toast.success(`Senha de ${passwordAgent.name} atualizada.`);
      setPasswordAgent(null);
      setPasswordForm({ password: "", confirmPassword: "" });
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setPasswordBusy(false);
    }
  };

  const sendPasswordReset = async (agent: Agent) => {
    try {
      const { data } = await api.post(`/api/v1/admin/support-agents/${agent.id}/password-reset`);
      if (data.sent) toast.success(`Link para redefinir a senha enviado para ${agent.email}.`);
      else toast.error("O e-mail de redefinição não foi enviado. Tente novamente.");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  if (!agents) return <LoadingState />;
  const activeCount = agents.filter((agent) => agent.active).length;

  return (
    <>
      <section className="space-y-4 rounded-xl border border-border bg-card p-5" data-testid="platform-support-agents">
        <h2 className="font-semibold">Equipe de atendimento</h2>
        <div className="divide-y divide-border">
          {agents.map((agent) => (
            <div key={agent.id} className="flex flex-wrap items-center gap-3 py-4" data-testid={`support-agent-${agent.id}`}>
              <span className="h-12 w-12 overflow-hidden rounded-full bg-muted text-center text-sm font-bold leading-[3rem]">
                {agent.photo ? <img src={photoUrl(agent.photo)} alt={agent.name} className="h-full w-full object-cover" /> : agent.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1"><p className="font-semibold">{agent.name}</p><p className="truncate text-xs text-muted-foreground">{agent.email}</p></div>
              <span className={`text-xs font-medium ${agent.online ? "text-emerald-600" : "text-muted-foreground"}`}>{agent.online ? "Online" : agent.active ? "Offline" : "Desativado"}</span>
              {agent.active && <>
                <Button type="button" variant="outline" size="sm" onClick={() => { setPasswordAgent(agent); setPasswordForm({ password: "", confirmPassword: "" }); }}><KeyRound className="mr-2 h-4 w-4" />Definir senha</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => void sendPasswordReset(agent)}><Mail className="mr-2 h-4 w-4" />Redefinir senha por e-mail</Button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-muted">
                  <ImagePlus className="h-4 w-4" />Foto
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => void uploadPhoto(agent, event)} />
                </label>
                <Button variant="ghost" size="icon" aria-label={`Desativar ${agent.name}`} onClick={() => void deactivate(agent)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </>}
            </div>
          ))}
          {activeCount < 5 && (
            <form onSubmit={create} className="grid gap-3 pt-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_auto]">
              <Input required minLength={2} maxLength={120} autoComplete="name" placeholder="Nome do atendente" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              <Input required type="email" autoComplete="email" placeholder="E-mail para acesso" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              <PasswordInput required minLength={10} maxLength={128} autoComplete="new-password" placeholder="Senha (10+ caracteres, letras e números)" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} data-testid="support-agent-password" />
              <PasswordInput required minLength={10} maxLength={128} autoComplete="new-password" placeholder="Confirmar senha" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} data-testid="support-agent-confirm-password" />
              <Button type="submit" disabled={busy}><Plus className="mr-2 h-4 w-4" />Criar conta</Button>
            </form>
          )}
          {activeCount < 5 && <p className="text-xs text-muted-foreground">A senha definida aqui será a senha de acesso do atendente. Ela deve ter ao menos 10 caracteres, incluindo letras e números.</p>}
        </div>
      </section>

      <Dialog open={Boolean(passwordAgent)} onOpenChange={(open) => {
        if (!open) {
          setPasswordAgent(null);
          setPasswordForm({ password: "", confirmPassword: "" });
        }
      }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Definir senha{passwordAgent ? ` de ${passwordAgent.name}` : ""}</DialogTitle></DialogHeader>
          <form onSubmit={setAgentPassword} className="space-y-4">
            <PasswordInput required minLength={10} maxLength={128} autoComplete="new-password" placeholder="Nova senha (10+ caracteres, letras e números)" value={passwordForm.password} onChange={(event) => setPasswordForm({ ...passwordForm, password: event.target.value })} data-testid="support-agent-new-password" />
            <PasswordInput required minLength={10} maxLength={128} autoComplete="new-password" placeholder="Confirmar nova senha" value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm({ ...passwordForm, confirmPassword: event.target.value })} data-testid="support-agent-new-password-confirm" />
            <p className="text-xs text-muted-foreground">A senha entra em vigor imediatamente e encerra as sessões ativas do atendente.</p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPasswordAgent(null)}>Cancelar</Button>
              <Button type="submit" disabled={passwordBusy}>{passwordBusy ? "Salvando..." : "Salvar senha"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
