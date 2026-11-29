import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { errMsg } from "@/shared/api/client";
import { bioClient, bioPageKey } from "../services/bioApi";
import { useLinkBioContext } from "./useLinkBioContext";

export const useBioApi = () => {
  const { organization_id } = useLinkBioContext();
  const { search } = useLocation();
  const selectedPage = new URLSearchParams(search).get("bio_page")
    || localStorage.getItem(bioPageKey(organization_id))
    || "";
  return useMemo(() => bioClient(organization_id, selectedPage), [organization_id, selectedPage]);
};

export const useLoad = <T,>(loader: () => Promise<T>) => {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try { setData(await loader()); setError(""); } catch (e) { setError(errMsg(e)); }
  }, [loader]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload, setData };
};
