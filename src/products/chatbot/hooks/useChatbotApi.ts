import { useMemo } from "react";
import { useChatbotContext } from "./useChatbotContext";
import { chatbotClient } from "../services/api";

export const useChatbotApi = () => {
  const { organization_id } = useChatbotContext();
  return useMemo(() => chatbotClient(organization_id), [organization_id]);
};
