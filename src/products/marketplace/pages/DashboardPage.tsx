import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTitle } from "@/shared/components/PageTitle";
import { LoadingState, ErrorState } from "@/shared/components/States";
import { errMsg } from "@/shared/api/client";
import { marketplaceApi, overviewPath } from "../services/api";
import { useMarketplaceContext } from "../hooks/useMarketplaceContext";

const LABELS: Record<string, string> = {"marketplace_sellers": "Vendedores", "marketplace_products": "Produtos", "marketplace_orders": "Pedidos"};
type MarketplaceProduct = { id: string; name: string; sku: string; price_cents: number; stock: number; status: string };

export default function DashboardPage() {
  const ctx = useMarketplaceContext();
  const [data, setData] = useState<{ counts: Record<string, number> } | null>(null);
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("0");
  const [stock, setStock] = useState("0");
  const [error, setError] = useState("");
  const api = useMemo(() => marketplaceApi(ctx.organization_id), [ctx.organization_id]);
  const loadProducts = useCallback(() => api.get("/api/v1/marketplace/products").then((r) => setProducts(r.data.items)).catch((e) => setError(errMsg(e))), [api]);
  useEffect(() => {
    api.get(overviewPath).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
    loadProducts();
  }, [api, loadProducts]);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    try {
      await api.post("/api/v1/marketplace/products", { name: name.trim(), sku: sku.trim(), price_cents: Number(price) * 100, stock: Number(stock), status: "draft" });
      setName(""); setSku(""); setPrice("0"); setStock("0"); toast.success("Produto criado"); await loadProducts();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (product: MarketplaceProduct) => {
    if (!window.confirm(`Excluir o produto "${product.name}"?`)) return;
    try { await api.delete(`/api/v1/marketplace/products/${product.id}`); toast.success("Produto excluído"); await loadProducts(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;
  return (
    <div className="space-y-6">
      <PageTitle title="Painel — Marketplace API" subtitle="Indicadores reais desta organização." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(data.counts).map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border bg-card p-5" data-testid={`marketplace-count-${k}`}>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{LABELS[k] || k}</p>
            <p className="mt-2 font-display text-3xl font-extrabold">{v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <form onSubmit={create} className="rounded-xl border border-border bg-card p-5 space-y-4">
              <h2 className="font-display font-bold">Novo produto</h2>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do produto" data-testid="marketplace-product-name" />
              <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU" data-testid="marketplace-product-sku" />
              <Input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Preço (R$)" data-testid="marketplace-product-price" />
              <Input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="Estoque" data-testid="marketplace-product-stock" />
              <Button type="submit" className="w-full rounded-full" data-testid="marketplace-product-create"><Plus className="mr-2 h-4 w-4" />Criar produto</Button>
            </form>
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-4 font-display font-bold">Produtos cadastrados</h2>
              {products.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum produto cadastrado.</p> : (
                <div className="divide-y divide-border">{products.map((product) => (
                  <div key={product.id} className="flex items-center justify-between py-3" data-testid={`marketplace-product-${product.id}`}>
                    <div><p className="font-semibold">{product.name}</p><p className="text-xs text-muted-foreground">{product.sku || "Sem SKU"} · R$ {(product.price_cents / 100).toFixed(2)} · Estoque {product.stock}</p></div>
                    <Button variant="ghost" size="icon" onClick={() => remove(product)} title="Excluir" data-testid={`marketplace-product-delete-${product.id}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                ))}</div>
              )}
            </div>
          </div>
    </div>
  );
}
