import { PageTitle } from "@/shared/components/PageTitle";
import SupportWhatsAppSettings from "./SupportWhatsAppSettings";

export default function SupportWhatsAppPage() {
  return (
    <div className="space-y-8" data-testid="admin-support-whatsapp-page">
      <PageTitle
        title="WhatsApp da empresa"
        subtitle="Configure o canal global de atendimento da plataforma LEAMSE."
      />
      <SupportWhatsAppSettings />
    </div>
  );
}
