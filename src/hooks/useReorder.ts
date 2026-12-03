import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type ReorderTable = "blog_posts" | "projects";
const queryKeyFor: Record<ReorderTable, string> = { blog_posts: "blog-posts", projects: "projects" };

/** Persists a full ordering: each id gets its index (1-based) as display_order. */
export const useReorder = (table: ReorderTable) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderedIds: string[]) => {
      const results = await Promise.all(
        orderedIds.map((id, index) =>
          supabase.from(table).update({ display_order: index + 1 }).eq("id", id),
        ),
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [queryKeyFor[table]] }),
  });
};
