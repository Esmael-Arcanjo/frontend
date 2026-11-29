import { lazy, startTransition, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/shared/auth/AuthContext";
import { LoadingState } from "@/shared/components/States";
import HomePage from "@/website/pages/HomePage";
import ProductPage from "@/website/pages/ProductPage";
import CheckoutPage from "@/website/pages/CheckoutPage";
import PaymentSuccessPage from "@/website/pages/PaymentSuccessPage";
import PaymentCancelPage from "@/website/pages/PaymentCancelPage";
import LoginPage from "@/website/pages/LoginPage";
import RegisterPage from "@/website/pages/RegisterPage";
import VerifyEmailPage from "@/website/pages/VerifyEmailPage";
import ForgotPasswordPage from "@/website/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/website/pages/ResetPasswordPage";
import AcceptInvitePage from "@/website/pages/AcceptInvitePage";
import AccountPage from "@/website/pages/AccountPage";
import NotFoundPage from "@/website/pages/NotFoundPage";
import SegmentPage from "@/website/pages/SegmentPage";
import SecurityPage from "@/website/pages/SecurityPage";
import CompanyPage from "@/website/pages/CompanyPage";
import PricingPage from "@/website/pages/PricingPage";
import TermsPage from "@/website/pages/TermsPage";
import PrivacyPage from "@/website/pages/PrivacyPage";
import { CookieConsent } from "@/website/components/CookieConsent";
import { VirtualAssistant } from "@/website/components/VirtualAssistant";
import { preloadProductAccess } from "@/shared/product/ProductAccessGuard";
import { PRODUCT_BASE_PATHS, PRODUCT_KEYS, PRODUCT_PRELOADERS } from "@/shared/product/productRegistry";

const CrmApp = lazy(PRODUCT_PRELOADERS["/crm"]);
const AdminApp = lazy(() => import("@/admin/AdminApp"));
const SupportAgentApp = lazy(() => import("@/support/SupportAgentApp"));
const ErpApp = lazy(PRODUCT_PRELOADERS["/erp"]);
const EmailApiApp = lazy(PRODUCT_PRELOADERS["/email-api"]);
const PaymentsApiApp = lazy(PRODUCT_PRELOADERS["/payments-api"]);
const MarketplaceApp = lazy(PRODUCT_PRELOADERS["/marketplace"]);
const RecebimentoApp = lazy(PRODUCT_PRELOADERS["/recebimento"]);
const MarketingApp = lazy(PRODUCT_PRELOADERS["/marketing"]);
const ChatbotApp = lazy(PRODUCT_PRELOADERS["/chatbot"]);
const LinkBioApp = lazy(PRODUCT_PRELOADERS["/link-bio"]);
const AssinaturaDocsApp = lazy(PRODUCT_PRELOADERS["/assinatura-documentos"]);
const RhApp = lazy(PRODUCT_PRELOADERS["/rh"]);
const PublicBioPage = lazy(() => import("@/products/link_bio/public/PublicBioPage"));
const ChatWidgetPage = lazy(() => import("@/products/chatbot/public/ChatWidgetPage"));

const ProductFrameNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (window.parent === window) return;
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const message = event.data;
      if (typeof message !== "object" || message === null || !("type" in message) || !("path" in message)) return;
      if ((message.type !== "LEAMSE_ACCOUNT_NAVIGATE" && message.type !== "LEAMSE_PRODUCT_PREFETCH") || typeof message.path !== "string") return;
      const target = new URL(message.path, window.location.origin);
      if (target.origin !== window.location.origin) return;
      const basePath = PRODUCT_BASE_PATHS.find((path) => target.pathname === path || target.pathname.startsWith(`${path}/`));
      if (!basePath) return;
      if (message.type === "LEAMSE_PRODUCT_PREFETCH") {
        void Promise.all([
          PRODUCT_PRELOADERS[basePath](),
          preloadProductAccess(PRODUCT_KEYS[basePath]),
        ]).catch((error: unknown) => {
          console.error(`Failed to preload product: ${basePath}`, error);
        });
        return;
      }
      const targetLocation = `${target.pathname}${target.search}${target.hash}`;
      const currentLocation = `${location.pathname}${location.search}${location.hash}`;
      if (targetLocation !== currentLocation) startTransition(() => navigate(targetLocation));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (window.parent !== window) {
      window.parent.postMessage(
        { type: "LEAMSE_PRODUCT_NAVIGATED", path: `${location.pathname}${location.search}${location.hash}` },
        window.location.origin,
      );
    }
  }, [location.hash, location.pathname, location.search]);

  return null;
};

export default function App() {
  return (
    <BrowserRouter>
      <ProductFrameNavigation />
      <AuthProvider>
        <Suspense fallback={<LoadingState />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/produtos/:slug" element={<ProductPage />} />
            <Route path="/contratar/:slug" element={<CheckoutPage />} />
            <Route path="/pagamento/sucesso" element={<PaymentSuccessPage />} />
            <Route path="/pagamento/cancelado" element={<PaymentCancelPage />} />
            <Route path="/entrar" element={<LoginPage />} />
            <Route path="/cadastro" element={<RegisterPage />} />
            <Route path="/verificar-email" element={<VerifyEmailPage />} />
            <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
            <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
            <Route path="/convite" element={<AcceptInvitePage />} />
            <Route path="/minha-conta" element={<AccountPage />} />
            <Route path="/admin/*" element={<AdminApp />} />
            <Route path="/atendimento/*" element={<SupportAgentApp />} />
            <Route path="/crm/*" element={<CrmApp />} />
            <Route path="/erp/*" element={<ErpApp />} />
            <Route path="/email-api/*" element={<EmailApiApp />} />
            <Route path="/payments-api/*" element={<PaymentsApiApp />} />
            <Route path="/marketplace/*" element={<MarketplaceApp />} />
            <Route path="/recebimento/*" element={<RecebimentoApp />} />
            <Route path="/marketing/*" element={<MarketingApp />} />
            <Route path="/chatbot/*" element={<ChatbotApp />} />
            <Route path="/link-bio/*" element={<LinkBioApp />} />
            <Route path="/assinatura-documentos/*" element={<AssinaturaDocsApp />} />
            <Route path="/rh/*" element={<RhApp />} />
            <Route path="/b/:handle" element={<PublicBioPage />} />
            <Route path="/chat/:botId" element={<ChatWidgetPage />} />
            <Route path="/segmentos/:key" element={<SegmentPage />} />
            <Route path="/seguranca" element={<SecurityPage />} />
            <Route path="/seguranca/:topic" element={<SecurityPage />} />
            <Route path="/empresas" element={<CompanyPage />} />
            <Route path="/empresas/:topic" element={<CompanyPage />} />
            <Route path="/precos" element={<PricingPage />} />
            <Route path="/termos" element={<TermsPage />} />
            <Route path="/termos/:topic" element={<TermsPage />} />
            <Route path="/privacidade" element={<PrivacyPage />} />
            <Route path="/privacidade/:topic" element={<PrivacyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        <Toaster richColors position="top-right" />
        <CookieConsent />
        <VirtualAssistant />
      </AuthProvider>
    </BrowserRouter>
  );
}
