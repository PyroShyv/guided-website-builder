import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, HardDrive, KeyRound, LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { ImagePicker } from "@/components/image-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useUser } from "@/hooks/use-user";
import { getProfile } from "@/lib/data";
import { passwordChangeSchema, passwordHint, profileSchema } from "@/lib/schemas";
import { getStorageUsage, MAX_STORAGE_BYTES, removeImage, uploadImage } from "@/lib/upload";
import { deleteMyAccount } from "@/lib/account.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações da conta — Meu Cantinho" },
      { name: "description", content: "Gerencie seu perfil, senha, privacidade e dados pessoais." },
      { property: "og:title", content: "Configurações — Meu Cantinho" },
      { property: "og:description", content: "Cuide da sua conta e da sua privacidade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function Section({
  icon,
  title,
  description,
  children,
  danger,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <section
      className={
        danger
          ? "rounded-[1.75rem] border border-destructive/40 bg-destructive/5 p-5 sm:p-7"
          : "paper-card p-5 sm:p-7"
      }
    >
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
        <span className={danger ? "text-destructive" : "text-primary"}>{icon}</span>
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function formatMb(bytes: number) {
  return `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}

function SettingsPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: profile } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => getProfile(userId),
    enabled: Boolean(userId),
  });
  const { data: used = 0, isLoading: usageLoading } = useQuery({
    queryKey: ["storage-usage", userId],
    queryFn: () => getStorageUsage(userId),
    enabled: Boolean(userId),
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", search: { redirect: "/inicio" }, replace: true });
  }

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <PageHeader
        eyebrow="Sua conta"
        title="Configurações"
        description="Cuide do seu perfil, da sua senha e dos seus dados."
      />
      <div className="mt-8 space-y-6">
        <Section
          icon={<UserRound className="size-5" />}
          title="Perfil"
          description="Seu nome aparece na saudação da página inicial."
        >
          {profile ? (
            <ProfileForm
              userId={userId}
              name={profile.name}
              avatarPath={profile.avatar_path}
              email={user?.email ?? ""}
            />
          ) : (
            <div className="h-32 animate-pulse rounded-xl bg-secondary/70" />
          )}
        </Section>
        <Section
          icon={<KeyRound className="size-5" />}
          title="Senha"
          description={`Use pelo menos ${passwordHint}.`}
        >
          <PasswordForm />
        </Section>
        <Section
          icon={<HardDrive className="size-5" />}
          title="Espaço para fotos"
          description="Fotos, imagens de metas, avatar e papel de parede contam no limite do plano gratuito."
        >
          {usageLoading ? (
            <div className="h-10 animate-pulse rounded-xl bg-secondary/70" />
          ) : (
            <>
              <div className="flex justify-between text-sm">
                <span>{formatMb(used)} usados</span>
                <span className="text-muted-foreground">de {formatMb(MAX_STORAGE_BYTES)}</span>
              </div>
              <Progress
                value={Math.min(100, (used / MAX_STORAGE_BYTES) * 100)}
                className="mt-2 h-2"
                aria-label="Espaço usado"
              />
            </>
          )}
        </Section>
        <Section
          icon={<LogOut className="size-5" />}
          title="Sessão"
          description="Saia da sua conta neste aparelho."
        >
          <Button variant="outline" className="rounded-full" onClick={signOut}>
            <LogOut />
            Sair da conta
          </Button>
        </Section>
        <Section
          danger
          icon={<AlertTriangle className="size-5" />}
          title="Excluir conta"
          description="Apaga para sempre seu perfil, diário, tarefas, metas, lembranças, personalização e todas as fotos."
        >
          <DeleteAccount />
        </Section>
      </div>
    </div>
  );
}

type ProfileValues = z.infer<typeof profileSchema>;

function ProfileForm({
  userId,
  name,
  avatarPath,
  email,
}: {
  userId: string;
  name: string;
  avatarPath: string | null;
  email: string;
}) {
  const queryClient = useQueryClient();
  const [avatarBusy, setAvatarBusy] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { name } });
  useEffect(() => reset({ name }), [name, reset]);

  async function onSubmit(values: ProfileValues) {
    const { error } = await supabase
      .from("profiles")
      .update({ name: values.name })
      .eq("id", userId);
    if (error) {
      toast.error("Não foi possível salvar seu nome.");
      return;
    }
    await supabase.auth.updateUser({ data: { name: values.name } });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["profile", userId] }),
      queryClient.invalidateQueries({ queryKey: ["auth-user"] }),
    ]);
    toast.success("Perfil atualizado.");
  }
  async function setAvatar(file: File | null) {
    if (!file) return;
    setAvatarBusy(true);
    try {
      const path = await uploadImage(userId, file);
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_path: path })
        .eq("id", userId);
      if (error) {
        await removeImage(path).catch(() => undefined);
        throw new Error("Não foi possível salvar a foto de perfil.");
      }
      if (avatarPath) await removeImage(avatarPath).catch(() => undefined);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["profile", userId] }),
        queryClient.invalidateQueries({ queryKey: ["storage-usage", userId] }),
      ]);
      toast.success("Foto de perfil atualizada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a foto.");
    } finally {
      setAvatarBusy(false);
    }
  }
  async function clearAvatar() {
    if (!avatarPath) return;
    const { error } = await supabase
      .from("profiles")
      .update({ avatar_path: null })
      .eq("id", userId);
    if (error) {
      toast.error("Não foi possível remover a foto.");
      return;
    }
    await removeImage(avatarPath).catch(() => undefined);
    await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
  }

  return (
    <div className="grid gap-6 sm:grid-cols-[10rem_1fr]">
      <ImagePicker
        label={avatarBusy ? "Enviando..." : "Foto"}
        currentPath={avatarPath}
        file={null}
        onFileChange={(file) => void setAvatar(file)}
        onClear={avatarPath ? () => void clearAvatar() : undefined}
        aspect="aspect-square"
      />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="profile-name">Nome</Label>
          <Input
            id="profile-name"
            className="soft-field mt-2 h-11 rounded-xl"
            {...register("name")}
          />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div>
          <Label htmlFor="profile-email">E-mail</Label>
          <Input
            id="profile-email"
            value={email}
            readOnly
            disabled
            className="soft-field mt-2 h-11 rounded-xl"
          />
        </div>
        <Button type="submit" className="rounded-full" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "Salvando..." : "Salvar perfil"}
        </Button>
      </form>
    </div>
  );
}

type PasswordValues = z.infer<typeof passwordChangeSchema>;

function PasswordForm() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordChangeSchema) });
  async function onSubmit({ password }: PasswordValues) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      toast.error(
        error.code === "weak_password"
          ? "Essa senha é fraca demais. Escolha outra."
          : error.code === "same_password"
            ? "A nova senha precisa ser diferente da atual."
            : "Não foi possível trocar a senha. Entre novamente e tente outra vez.",
      );
      return;
    }
    reset({ password: "", confirmation: "" });
    toast.success("Senha atualizada.");
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
      <div>
        <Label htmlFor="new-pass">Nova senha</Label>
        <Input
          id="new-pass"
          type="password"
          autoComplete="new-password"
          className="soft-field mt-2 h-11 rounded-xl"
          {...register("password")}
        />
        {errors.password && (
          <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>
      <div>
        <Label htmlFor="confirm-pass">Repita a nova senha</Label>
        <Input
          id="confirm-pass"
          type="password"
          autoComplete="new-password"
          className="soft-field mt-2 h-11 rounded-xl"
          {...register("confirmation")}
        />
        {errors.confirmation && (
          <p className="mt-1 text-xs text-destructive">{errors.confirmation.message}</p>
        )}
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" variant="secondary" className="rounded-full" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Trocar senha"}
        </Button>
      </div>
    </form>
  );
}

function DeleteAccount() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const deleteAccount = useServerFn(deleteMyAccount);
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await deleteAccount();
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut({ scope: "local" });
      toast.success("Sua conta e seus dados foram excluídos.");
      navigate({ to: "/", replace: true });
    } catch {
      toast.error("Não foi possível excluir a conta agora. Tente novamente em instantes.");
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setConfirmation("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive" className="rounded-full">
          Excluir minha conta
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            Excluir sua conta para sempre?
          </DialogTitle>
          <DialogDescription className="leading-6">
            Tudo o que você guardou será apagado e não poderá ser recuperado. Para confirmar, digite{" "}
            <strong className="text-foreground">EXCLUIR</strong>.
          </DialogDescription>
        </DialogHeader>
        <Input
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          aria-label="Digite EXCLUIR para confirmar"
          className="soft-field h-11 rounded-xl"
          autoComplete="off"
        />
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={confirmation !== "EXCLUIR" || pending}
            onClick={confirm}
          >
            {pending ? "Excluindo..." : "Excluir definitivamente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
