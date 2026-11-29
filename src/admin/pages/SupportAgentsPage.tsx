import { PageTitle } from "@/shared/components/PageTitle";
import SupportAgentsManagement from "./SupportAgentsManagement";

export default function SupportAgentsPage() {
  return (
    <div className="space-y-8" data-testid="admin-support-agents">
      <PageTitle
        title="Equipe de atendimento"
        subtitle="Gerencie os atendentes da plataforma LEAMSE, separados das contas de clientes e empresas assinantes."
      />
      <SupportAgentsManagement />
    </div>
  );
}
