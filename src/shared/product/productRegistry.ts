export const PRODUCT_PRELOADERS = {
  "/crm": () => import("@/products/crm/CrmApp"),
  "/erp": () => import("@/products/erp/ErpApp"),
  "/email-api": () => import("@/products/email_api/EmailApiApp"),
  "/payments-api": () => import("@/products/payments_api/PaymentsApiApp"),
  "/marketplace": () => import("@/products/marketplace/MarketplaceApp"),
  "/recebimento": () => import("@/products/recebimento/RecebimentoApp"),
  "/marketing": () => import("@/products/marketing/MarketingApp"),
  "/chatbot": () => import("@/products/chatbot/ChatbotApp"),
  "/link-bio": () => import("@/products/link_bio/LinkBioApp"),
  "/assinatura-documentos": () => import("@/products/assinatura_docs/AssinaturaDocsApp"),
  "/rh": () => import("@/products/rh/RhApp"),
} as const;

export const PRODUCT_BASE_PATHS = Object.keys(PRODUCT_PRELOADERS);

export const PRODUCT_KEYS: Record<string, string> = {
  "/crm": "crm",
  "/erp": "erp",
  "/email-api": "email_api",
  "/payments-api": "payments_api",
  "/marketplace": "marketplace",
  "/recebimento": "recebimento",
  "/marketing": "marketing",
  "/chatbot": "chatbot",
  "/link-bio": "link_bio",
  "/assinatura-documentos": "assinatura_docs",
  "/rh": "rh",
};
