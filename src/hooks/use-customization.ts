import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getCustomization, type Customization } from "@/lib/data";
import type { Database } from "@/integrations/supabase/types";

type CustomizationUpdate = Database["public"]["Tables"]["user_customization"]["Update"];
export type SaveStatus = "saved" | "saving" | "error";

export function useCustomization(userId: string) {
  return useQuery({
    queryKey: ["customization", userId],
    queryFn: () => getCustomization(userId),
    enabled: Boolean(userId),
    staleTime: 5 * 60_000,
  });
}

/**
 * Aplica mudanças na tela na hora (cache otimista) e grava no banco depois de uma pausa curta,
 * juntando várias alterações seguidas em uma única gravação.
 */
export function useSaveCustomization(userId: string, delay = 700) {
  const queryClient = useQueryClient();
  const pending = useRef<CustomizationUpdate>({});
  const timer = useRef<number | undefined>(undefined);
  const [status, setStatus] = useState<SaveStatus>("saved");

  const flush = useCallback(async () => {
    const changes = pending.current;
    pending.current = {};
    if (!userId || Object.keys(changes).length === 0) return;
    setStatus("saving");
    const { data, error } = await supabase
      .from("user_customization")
      .update(changes)
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error) {
      setStatus("error");
      await queryClient.invalidateQueries({ queryKey: ["customization", userId] });
      return;
    }
    queryClient.setQueryData<Customization>(["customization", userId], data);
    setStatus("saved");
  }, [queryClient, userId]);

  const save = useCallback(
    (changes: CustomizationUpdate) => {
      queryClient.setQueryData<Customization>(["customization", userId], (current) =>
        current ? ({ ...current, ...changes } as Customization) : current,
      );
      pending.current = { ...pending.current, ...changes };
      setStatus("saving");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        void flush();
      }, delay);
    },
    [delay, flush, queryClient, userId],
  );

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      void flush();
    },
    [flush],
  );

  return { save, status };
}
