import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, errMsg } from "@/shared/api/client";
import { LoadingState } from "@/shared/components/States";

type WhatsApp = { configured: boolean; status: string; base_url?: string; has_api_key: boolean };

export default function SupportWhatsAppSettings() {
  const [whatsapp, setWhatsApp] = useState<WhatsApp | null>(null);
  const [form, setForm] = useState({ base_url: "", api_key: "" });
  const [qr, setQr] = useState("");

  const loadWhatsApp = useCallback(async () => {
    try {
      const { data } = await api.get("/api/v1/admin/support-agents/whatsapp");
      setWhatsApp(data);
      setForm((current) => ({ ...current, base_url: data.base_url || current.base_url }));
    } catch (error) {
      toast.error(errMsg(error));
    }
  }, []);

  useEffect(() => {
    void loadWhatsApp();
  }, [loadWhatsApp]);

  useEffect(() => {
    if (!qr) return;
    const timer = window.setInterval(async () => {
      try {
        const { data } = await api.get("/api/v1/admin/support-agents/whatsapp/status");
        setWhatsApp((current) => current ? { ...current, status: data.status } : current);
        if (data.status === "open") setQr("");
      } catch (error) {
        toast.error(errMsg(error));
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [qr]);

  const saveConfiguration = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const { data } = await api.put("/api/v1/admin/support-agents/whatsapp", form);
      setWhatsApp(data);
      setForm((current) => ({ ...current, api_key: "" }));
      toast.success("Configuração do WhatsApp salva.");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const connectWhatsApp = async () => {
    try {
      const { data } = await api.post("/api/v1/admin/support-agents/whatsapp/connect");
      setQr(data.qr || "");
      setWhatsApp((current) => current ? { ...current, status: data.status } : current);
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  if (!whatsapp) return <LoadingState />;

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5" data-testid="platform-support-whatsapp">
      <div className="flex items-center justify-between gap-3">
        <div><h2 className="font-semibold">WhatsApp da empresa</h2><p className="text-sm text-muted-foreground">Canal global de atendimento da plataforma LEAMSE.</p></div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${whatsapp.status === "open" ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"}`}>{whatsapp.status === "open" ? "Conectado" : whatsapp.status === "connecting" ? "Conectando" : "Desconectado"}</span>
      </div>
      <form onSubmit={saveConfiguration} className="grid gap-3 sm:grid-cols-2">
        <Input required type="url" placeholder="https://servidor-evolution-api" value={form.base_url} onChange={(event) => setForm({ ...form, base_url: event.target.value })} />
        <Input type="password" autoComplete="new-password" placeholder={whatsapp.has_api_key ? "Chave configurada (deixe vazio para manter)" : "Chave da Evolution API"} value={form.api_key} onChange={(event) => setForm({ ...form, api_key: event.target.value })} />
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit">Salvar configuração</Button>
          <Button type="button" variant="outline" onClick={() => void connectWhatsApp()}><Link2 className="mr-2 h-4 w-4" />Conectar WhatsApp</Button>
        </div>
      </form>
      {qr && <div className="grid justify-items-center gap-2 rounded-lg border border-border p-4"><p className="text-sm font-medium">Escaneie o QR Code com o WhatsApp da empresa</p><img src={qr.startsWith("data:") ? qr : `data:image/png;base64,${qr}`} alt="QR Code para conectar WhatsApp" className="h-56 w-56" /></div>}
    </section>
  );
}
