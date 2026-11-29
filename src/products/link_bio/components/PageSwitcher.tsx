import { FormEvent, useCallback, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errMsg } from "@/shared/api/client";
import { ErrorState, LoadingState } from "@/shared/components/States";
import { useBioApi, useLoad } from "../hooks/useBioApi";
import { useLinkBioContext } from "../hooks/useLinkBioContext";
import { bioPageKey } from "../services/bioApi";

type PageItem = { id: string; handle: string; display_name: string };

export const PageSwitcher = () => {
  const api = useBioApi();
  const { organization_id } = useLinkBioContext();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(
    useCallback(() => api.pages() as Promise<{ items: PageItem[]; limit: number }>, [api])
  );
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const stored = localStorage.getItem(bioPageKey(organization_id));
  const current = data?.items.find((p) => p.id === stored)?.id || data?.items[0]?.id;
  const select = (id: string) => {
    localStorage.setItem(bioPageKey(organization_id), id);
    const params = new URLSearchParams(location.search);
    params.set("bio_page", id);
    navigate({ pathname: location.pathname, search: `?${params}`, hash: location.hash }, { replace: true });
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    try { const p = await api.createPage({ display_name: name.trim(), profile_type: "person" }); toast.success("Página criada"); select(p.id); }
    catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <div className="flex items-center gap-2" data-testid="bio-page-switcher">
      {data && data.items.length > 0 && (
        <select value={current} onChange={(e) => select(e.target.value)} className="h-9 max-w-[38vw] truncate rounded-lg border border-input bg-background px-2 text-sm" data-testid="bio-page-select">
          {data.items.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}
        </select>
      )}
      <Button size="sm" variant="outline" className="shrink-0 rounded-full whitespace-nowrap" onClick={() => setOpen(true)} title={data ? `${data.items.length}/${data.limit} páginas` : "Criar ou selecionar uma página"} data-testid="bio-page-new">
        <Plus className="h-4 w-4" /><span>Nova página</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="bio-page-new-dialog">
          <DialogHeader><DialogTitle>{data ? `Nova página (${data.items.length}/${data.limit})` : "Nova página"}</DialogTitle></DialogHeader>
          {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <LoadingState label="Carregando páginas..." /> : data.items.length >= data.limit ? (
            <p className="text-sm" data-testid="bio-page-limit">{data.limit === 1 ? "No plano Grátis você tem 1 página." : `Você já usa as ${data.limit} páginas do seu plano.`} {data.limit === 1 && <a href="/contratar/link-bio" className="font-semibold underline">Faça upgrade para ter até 3.</a>}</p>
          ) : (
            <form onSubmit={create} className="space-y-4">
              <div className="space-y-2"><Label htmlFor="np-name">Nome exibido na página</Label><Input id="np-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} data-testid="bio-page-new-name" /></div>
              <Button type="submit" className="rounded-full" data-testid="bio-page-new-submit">Criar página</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
