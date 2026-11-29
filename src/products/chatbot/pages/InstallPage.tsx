import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errMsg } from "@/shared/api/client";
import { PageTitle } from "@/shared/components/PageTitle";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/States";
import { useChatbotApi } from "../hooks/useChatbotApi";
import { Bot } from "../services/api";
import { BASE_PATH } from "../utils/constants";

const API = process.env.REACT_APP_BACKEND_URL;

export default function InstallPage() {
  const api = useChatbotApi();
  const [bots, setBots] = useState<Bot[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.bots().then(setBots).catch((e) => setError(errMsg(e))); }, [api]);
  if (error) return <ErrorState message={error} />;
  if (!bots) return <LoadingState />;
  if (!bots.length) return <EmptyState title="Crie um bot primeiro" description="Depois volte aqui para copiar o código do site." />;
  return (
    <div className="space-y-6" data-testid="chatbot-install-page">
      <PageTitle title="Instalar no site" subtitle="Cole o código antes de </body> no seu site. O botão de chat aparece no canto da tela." />
      {bots.map((b) => {
        const snippet = `<script src="${API}/api/v1/public/chatbot/${b.id}/widget.js" async></script>`;
        return (
          <div key={b.id} className="space-y-3 rounded-xl border border-border bg-card p-6" data-testid={`chatbot-install-${b.id}`}>
            <p className="font-semibold">{b.name} {b.status !== "active" && <span className="text-xs text-destructive">(pausado — ative para funcionar)</span>}</p>
            <pre className="overflow-x-auto rounded-lg bg-foreground p-4 text-xs text-background">{snippet}</pre>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(snippet); toast.success("Código copiado"); }} data-testid={`chatbot-copy-${b.id}`}><Copy className="mr-1 h-4 w-4" /> Copiar código</Button>
              <Button size="sm" asChild className="rounded-full"><Link to={`/chat/${b.id}`} target="_blank" data-testid={`chatbot-test-${b.id}`}>Testar o chat</Link></Button>
            </div>
          </div>
        );
      })}
      <p className="text-xs text-muted-foreground">Conversas aparecem em <Link to={`${BASE_PATH}/conversas`} className="underline">Conversas</Link>.</p>
    </div>
  );
}
