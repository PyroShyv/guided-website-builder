import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Exclui a conta de quem está logado: primeiro as fotos guardadas, depois o usuário.
 * As tabelas pessoais são apagadas em cascata pelo banco (profiles → demais tabelas).
 * Roda só no servidor, porque precisa da chave de serviço.
 */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;
    const storage = supabaseAdmin.storage.from("personal-files");

    for (;;) {
      const { data: files, error } = await storage.list(userId, { limit: 1000 });
      if (error) throw new Error("Não foi possível listar os arquivos da conta.");
      if (!files.length) break;
      const { error: removeError } = await storage.remove(
        files.map((file) => `${userId}/${file.name}`),
      );
      if (removeError) throw new Error("Não foi possível apagar os arquivos da conta.");
      if (files.length < 1000) break;
    }

    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw new Error("Não foi possível excluir a conta.");
    return { deleted: true };
  });
