import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { passwordChangeSchema } from "@/lib/schemas";

const schema = passwordChangeSchema;
type Values = z.infer<typeof schema>;

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Definir nova senha — Meu Cantinho" },
      {
        name: "description",
        content: "Defina uma nova senha para acessar seu Meu Cantinho com segurança.",
      },
      { property: "og:title", content: "Nova senha — Meu Cantinho" },
      { property: "og:description", content: "Recupere o acesso ao seu espaço pessoal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => {
    async function verifyRecovery() {
      const isRecovery =
        new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
      const { data } = await supabase.auth.getSession();
      setStatus(isRecovery && data.session ? "ready" : "invalid");
    }
    void verifyRecovery();
  }, []);
  async function onSubmit({ password }: Values) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      toast.error("Não foi possível atualizar a senha. Abra novamente o link recebido.");
      return;
    }
    toast.success("Senha atualizada. Bem-vindo de volta!");
    navigate({ to: "/inicio", replace: true });
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-md">
        <AppLogo />
        <div className="paper-card mt-8 p-7 sm:p-9">
          <KeyRound className="size-7 text-primary" />
          <h1 className="mt-5 text-4xl font-semibold">Uma nova senha</h1>
          {status === "checking" && (
            <p className="mt-4 text-sm text-muted-foreground">Verificando seu link seguro...</p>
          )}
          {status === "invalid" && (
            <>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Este link é inválido ou já expirou. Solicite uma nova recuperação de senha.
              </p>
              <Button asChild className="mt-6 rounded-full">
                <Link to="/auth" search={{ redirect: "/inicio" }}>
                  Solicitar novo link
                </Link>
              </Button>
            </>
          )}
          {status === "ready" && (
            <>
              <p className="mt-3 text-sm text-muted-foreground">
                Escolha uma senha que só você conheça.
              </p>
              <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5">
                <div>
                  <Label htmlFor="new-password">Nova senha</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    className="soft-field mt-2 h-12 rounded-xl"
                    {...register("password")}
                  />
                  {errors.password && (
                    <p className="mt-1.5 text-xs text-destructive">{errors.password.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="confirm-password">Repita a nova senha</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    className="soft-field mt-2 h-12 rounded-xl"
                    {...register("confirmation")}
                  />
                  {errors.confirmation && (
                    <p className="mt-1.5 text-xs text-destructive">{errors.confirmation.message}</p>
                  )}
                </div>
                <Button type="submit" disabled={isSubmitting} className="h-12 w-full rounded-full">
                  {isSubmitting ? "Salvando..." : "Salvar nova senha"}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
