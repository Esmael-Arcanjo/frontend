import { productApi } from "@/shared/api/client";
import { PRODUCT_KEY } from "../utils/constants";

export type Rule = { keywords: string[]; reply: string };
export type Bot = { id: string; name: string; greeting: string; fallback: string; handoff_keyword: string; color: string; status: "active" | "paused"; rules: Rule[] };
export type BotInput = Omit<Bot, "id">;
export type Conversation = { id: string; bot_id: string; bot_name: string; visitor_name: string | null; mode: "bot" | "human" | "closed"; last_text: string; unread: number; updated_at: string };
export type ChatMessage = { id: string; sender: "visitor" | "bot" | "agent"; text: string; at: string };
export type Overview = { bots: number; conversations_total: number; conversations_7d: number; messages_total: number; waiting_human: number; resolved_by_bot_pct: number; month_used: number; month_limit: number };

const B = `/api/v1/${PRODUCT_KEY}`;
export const chatbotApi = (organizationId: string) => productApi(organizationId);
export const overviewPath = `${B}/overview`;

export const chatbotClient = (orgId: string) => {
  const http = productApi(orgId);
  return {
    overview: async (): Promise<Overview> => (await http.get(`${B}/overview`)).data,
    bots: async (): Promise<Bot[]> => (await http.get(`${B}/bots`)).data.items,
    createBot: async (b: BotInput): Promise<Bot> => (await http.post(`${B}/bots`, b)).data,
    updateBot: async (id: string, b: BotInput): Promise<Bot> => (await http.put(`${B}/bots/${id}`, b)).data,
    deleteBot: async (id: string) => { await http.delete(`${B}/bots/${id}`); },
    conversations: async (mode?: string): Promise<Conversation[]> => (await http.get(`${B}/conversations`, { params: { mode: mode || undefined } })).data.items,
    conversation: async (id: string): Promise<{ conversation: Conversation; messages: ChatMessage[] }> => (await http.get(`${B}/conversations/${id}`)).data,
    reply: async (id: string, text: string) => (await http.post(`${B}/conversations/${id}/reply`, { text })).data,
    setMode: async (id: string, mode: string) => (await http.post(`${B}/conversations/${id}/mode`, { mode })).data,
  };
};
