import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Heart, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { passwordHint, strongPasswordSchema } from "@/lib/schemas";
import heroImage from "@/assets/cantinho-vintage.jpg";

const emailSchema = z.string().trim().email("Digite um e-mail válido.");
const passwordSchema = strongPasswordSchema;
const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Digite sua senha."),
});
const signupSchema = z.object({
  name: z.string().trim().min(2, "Digite seu nome."),
  email: emailSchema,
  password: passwordSchema,
});
const forgotSchema = z.object({ email: emailSchema });
type Mode = "login" | "signup" | "forgot";
type LoginValues = z.infer<typeof loginSchema>;
type SignupValues = z.infer<typeof signupSchema>;
type ForgotValues = z.infer<typeof forgotSchema>;

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect: string } => {
    const value =
      typeof search["redirect"] === "string" &&
      search["redirect"].startsWith("/") &&
      !search["redirect"].startsWith("//")
        ? search["redirect"]
        : "/inicio";
    return { redirect: value };
  },
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Meu Cantinho" },
      {
        name: "description",
        content: "Acesse seu espaço pessoal ou crie gratuitamente o seu Meu Cantinho.",
      },
      { property: "og:title", content: "Entre no Meu Cantinho" },
      { property: "og:description", content: "Seu espaço pessoal espera por você." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const { redirect } = Route.useSearch();
  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden lg:block">
        <img
          src={heroImage}
          alt="Diário e fotografias sobre uma mesa iluminada pelo sol"
          width={1920}
          height={1280}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/75 via-foreground/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-primary-foreground">
          <Heart className="size-7 fill-accent text-accent" />
          <blockquote className="mt-5 max-w-lg font-display text-5xl font-medium leading-tight">
            “Cuide da sua história com o mesmo carinho com que você vive cada capítulo.”
          </blockquote>
          <p className="mt-5 text-sm opacity-80">Meu Cantinho — um lugar só seu.</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md animate-fade-up">
          <Link to="/" className="inline-flex">
            <AppLogo />
          </Link>
          {confirmationEmail ? (
            <div className="mt-14 text-center">
              <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
                <MailCheck className="size-7" />
              </span>
              <h1 className="mt-6 text-4xl font-semibold">Confira seu e-mail</h1>
              <p className="mt-4 leading-7 text-muted-foreground">
                Enviamos um link de confirmação para{" "}
                <strong className="text-foreground">{confirmationEmail}</strong>. Clique nele para
                ativar sua conta e depois entre no seu cantinho.
              </p>
              <Button
                className="mt-7 rounded-full"
                onClick={() => {
                  setConfirmationEmail("");
                  setMode("login");
                }}
              >
                Voltar para o login
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-12">
                <p className="eyebrow">
                  {mode === "signup"
                    ? "Comece sua história"
                    : mode === "forgot"
                      ? "Recuperar acesso"
                      : "Que bom ter você aqui"}
                </p>
                <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
                  {mode === "signup"
                    ? "Crie seu cantinho"
                    : mode === "forgot"
                      ? "Vamos encontrar sua conta"
                      : "Entre no seu cantinho"}
                </h1>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {mode === "signup"
                    ? "Leva só um instante. Seu espaço começa com seu nome e e-mail."
                    : mode === "forgot"
                      ? "Enviaremos um link seguro para você definir uma nova senha."
                      : "Suas tarefas, pensamentos e lembranças esperam por você."}
                </p>
              </div>
              {mode === "login" && (
                <LoginForm redirectTo={redirect} onForgot={() => setMode("forgot")} />
              )}
              {mode === "signup" && <SignupForm onSuccess={setConfirmationEmail} />}
              {mode === "forgot" && <ForgotForm />}
              <div className="mt-7 text-center text-sm text-muted-foreground">
                {mode === "login" ? (
                  <>
                    Ainda não tem um cantinho?{" "}
                    <button
                      className="font-semibold text-primary hover:underline"
                      onClick={() => setMode("signup")}
                    >
                      Criar conta
                    </button>
                  </>
                ) : mode === "signup" ? (
                  <>
                    Já tem uma conta?{" "}
                    <button
                      className="font-semibold text-primary hover:underline"
                      onClick={() => setMode("login")}
                    >
                      Entrar
                    </button>
                  </>
                ) : (
                  <button
                    className="inline-flex items-center gap-2 font-semibold text-primary hover:underline"
                    onClick={() => setMode("login")}
                  >
                    <ArrowLeft className="size-4" />
                    Voltar para o login
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

function FieldError({ message }: { message?: string | undefined }) {
  return message ? <p className="mt-1.5 text-xs text-destructive">{message}</p> : null;
}

function LoginForm({ redirectTo, onForgot }: { redirectTo: string; onForgot: () => void }) {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });
  async function onSubmit(values: LoginValues) {
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) {
      toast.error("E-mail ou senha incorretos. Confira os dados e tente novamente.");
      return;
    }
    navigate({ to: redirectTo });
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
      <div>
        <Label htmlFor="login-email">E-mail</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          className="soft-field mt-2 h-12 rounded-xl"
          {...register("email")}
        />
        <FieldError message={errors.email?.message} />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <Label htmlFor="login-password">Senha</Label>
          <button type="button" onClick={onForgot} className="text-xs text-primary hover:underline">
            Esqueci minha senha
          </button>
        </div>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha"
          className="soft-field mt-2 h-12 rounded-xl"
          {...register("password")}
        />
        <FieldError message={errors.password?.message} />
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-12 w-full rounded-full">
        {isSubmitting ? "Entrando..." : "Entrar"}
        <ArrowRight />
      </Button>
    </form>
  );
}

function SignupForm({ onSuccess }: { onSuccess: (email: string) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) });
  async function onSubmit(values: SignupValues) {
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: { data: { name: values.name }, emailRedirectTo: window.location.origin },
    });
    if (error) {
      const message =
        error.code === "weak_password"
          ? `Escolha uma senha mais forte, com pelo menos ${passwordHint}.`
          : error.message.includes("already registered")
            ? "Este e-mail já possui uma conta. Tente entrar."
            : "Não foi possível criar sua conta. Tente novamente.";
      toast.error(message);
      return;
    }
    if (!data.session) {
      onSuccess(values.email);
      return;
    }
    toast.success("Seu cantinho foi criado!");
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
      <div>
        <Label htmlFor="signup-name">Como podemos chamar você?</Label>
        <Input
          id="signup-name"
          autoComplete="name"
          placeholder="Seu nome"
          className="soft-field mt-2 h-12 rounded-xl"
          {...register("name")}
        />
        <FieldError message={errors.name?.message} />
      </div>
      <div>
        <Label htmlFor="signup-email">E-mail</Label>
        <Input
          id="signup-email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          className="soft-field mt-2 h-12 rounded-xl"
          {...register("email")}
        />
        <FieldError message={errors.email?.message} />
      </div>
      <div>
        <Label htmlFor="signup-password">Crie uma senha</Label>
        <Input
          id="signup-password"
          type="password"
          autoComplete="new-password"
          placeholder={passwordHint}
          className="soft-field mt-2 h-12 rounded-xl"
          {...register("password")}
        />
        <FieldError message={errors.password?.message} />
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-12 w-full rounded-full">
        {isSubmitting ? "Criando..." : "Criar meu cantinho"}
        <ArrowRight />
      </Button>
      <p className="text-center text-xs leading-5 text-muted-foreground">
        Ao criar sua conta, você concorda com o uso dos seus dados para manter seu espaço pessoal.
      </p>
    </form>
  );
}

function ForgotForm() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) });
  async function onSubmit({ email }: ForgotValues) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast.error("Não foi possível enviar o link. Aguarde um instante e tente novamente.");
      return;
    }
    setSent(true);
  }
  if (sent)
    return (
      <div className="mt-8 rounded-2xl border border-border bg-secondary/45 p-5 text-sm leading-6 text-secondary-foreground">
        <MailCheck className="mb-3 size-5 text-primary" />
        Se o e-mail estiver cadastrado, você receberá o link em alguns instantes. Confira também a
        pasta de spam.
      </div>
    );
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
      <div>
        <Label htmlFor="forgot-email">E-mail da conta</Label>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          placeholder="voce@exemplo.com"
          className="soft-field mt-2 h-12 rounded-xl"
          {...register("email")}
        />
        <FieldError message={errors.email?.message} />
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting} className="h-12 w-full rounded-full">
        {isSubmitting ? "Enviando..." : "Enviar link de recuperação"}
        <ArrowRight />
      </Button>
    </form>
  );
}
