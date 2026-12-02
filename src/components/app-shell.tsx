import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckSquare2,
  ChevronDown,
  Heart,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Repeat,
  Search,
  Settings,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@/hooks/use-user";
import { useCustomization } from "@/hooks/use-customization";
import { useSignedUrl } from "@/hooks/use-signed-url";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, type Customization } from "@/lib/data";
import { fonts, isFontId, isThemeId, readableTextOn } from "@/lib/theme";
import { cn } from "@/lib/utils";

const themedProperties = [
  "--primary",
  "--sidebar-primary",
  "--ring",
  "--sidebar-ring",
  "--primary-foreground",
  "--sidebar-primary-foreground",
  "--accent",
  "--accent-foreground",
  "--heading-font",
] as const;

/** Aplica tema, cores e fonte no <html>, para que janelas e menus (renderizados fora do layout) também mudem. */
function useApplyCustomization(customization: Customization | undefined) {
  useEffect(() => {
    const root = document.documentElement;
    const theme = customization && isThemeId(customization.theme) ? customization.theme : "vintage";
    root.dataset["theme"] = theme;
    if (customization) {
      const font = isFontId(customization.font_family)
        ? fonts[customization.font_family].stack
        : fonts.cormorant.stack;
      const values: Record<(typeof themedProperties)[number], string> = {
        "--primary": customization.primary_color,
        "--sidebar-primary": customization.primary_color,
        "--ring": customization.primary_color,
        "--sidebar-ring": customization.primary_color,
        "--primary-foreground": readableTextOn(customization.primary_color),
        "--sidebar-primary-foreground": readableTextOn(customization.primary_color),
        "--accent": customization.secondary_color,
        "--accent-foreground": readableTextOn(customization.secondary_color),
        "--heading-font": font,
      };
      for (const property of themedProperties) root.style.setProperty(property, values[property]);
    }
    return () => {
      delete root.dataset["theme"];
      for (const property of themedProperties) root.style.removeProperty(property);
    };
  }, [customization]);
}

function Wallpaper({ path }: { path: string | null | undefined }) {
  const { data: url } = useSignedUrl(path);
  if (!path || !url) return null;
  return (
    <div
      className="wallpaper-layer"
      style={{ backgroundImage: `url("${url}")` }}
      aria-hidden="true"
    />
  );
}

function HeaderSearch({ className }: { className?: string }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    const q = value.trim();
    if (!q) return;
    navigate({ to: "/busca", search: { q } });
  }
  return (
    <form onSubmit={submit} role="search" className={cn("relative", className)}>
      <Search
        className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Buscar notas, tarefas, metas, lembranças..."
        aria-label="Buscar no meu cantinho"
        className="soft-field h-11 rounded-full pl-10"
      />
    </form>
  );
}

const navigation = [
  { to: "/inicio", label: "Início", icon: LayoutDashboard },
  { to: "/diario", label: "Diário", icon: BookOpen },
  { to: "/tarefas", label: "Tarefas", icon: CheckSquare2 },
  { to: "/metas", label: "Metas", icon: Target },
  { to: "/lembrancas", label: "Lembranças", icon: Image },
  { to: "/habitos", label: "Hábitos", icon: Repeat },
  { to: "/favoritos", label: "Favoritos", icon: Heart },
] as const;

function Navigation({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  return (
    <nav className="mt-9 space-y-1.5" aria-label="Navegação principal">
      {navigation.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          onClick={onNavigate}
          activeOptions={{ exact: true }}
          activeProps={{ "aria-current": "page" }}
          className={cn(
            "group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-sidebar-foreground/75 transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&[aria-current=page]]:bg-sidebar-accent [&[aria-current=page]]:text-sidebar-accent-foreground [&[aria-current=page]]:shadow-sm",
          )}
        >
          <Icon
            className="size-[1.1rem] stroke-[1.7] transition-transform group-hover:scale-105"
            aria-hidden="true"
          />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function PersonalizeCard() {
  return (
    <div className="mt-auto rounded-2xl border border-sidebar-border/80 bg-sidebar-accent/45 p-4">
      <Sparkles className="size-5 text-primary" aria-hidden="true" />
      <p className="mt-3 font-display text-lg font-semibold leading-tight">
        Um lugar com a sua cara
      </p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Escolha cores, temas e organize seus widgets.
      </p>
      <Button asChild variant="secondary" size="sm" className="mt-4 w-full rounded-full">
        <Link to="/personalizar">
          <Palette />
          Personalizar
        </Link>
      </Button>
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: (() => void) | undefined }) {
  return (
    <div className="flex h-full flex-col px-5 pb-5 pt-7">
      <Link to="/inicio" onClick={onNavigate} aria-label="Meu Cantinho — Início">
        <AppLogo />
      </Link>
      <Navigation onNavigate={onNavigate} />
      <div className="my-6 vintage-divider" />
      <Link
        to="/configuracoes"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <Settings className="size-[1.1rem] stroke-[1.7]" />
        Configurações
      </Link>
      <div className="flex min-h-48 flex-1 pt-5">
        <PersonalizeCard />
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: profile } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => getProfile(userId),
    enabled: Boolean(userId),
  });
  const { data: customization } = useCustomization(userId);
  const { data: avatarUrl } = useSignedUrl(profile?.avatar_path);
  useApplyCustomization(customization);
  const name =
    profile?.name ||
    (user?.user_metadata?.["name"] as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Você";
  const initial = name.trim().charAt(0).toUpperCase();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Não foi possível sair. Tente novamente.");
      return;
    }
    navigate({ to: "/auth", search: { redirect: "/inicio" }, replace: true });
  }

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Wallpaper path={customization?.background_path} />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-sidebar-border bg-sidebar lg:block">
        <Sidebar />
      </aside>
      <header className="sticky top-0 z-20 flex h-20 items-center justify-between gap-4 border-b border-border/70 bg-background/85 px-4 backdrop-blur-xl sm:px-7 lg:ml-64 lg:h-24 lg:px-10">
        <div className="flex items-center gap-3 lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu />
          </Button>
          <AppLogo compact />
        </div>
        <HeaderSearch className="hidden w-full max-w-md md:block" />
        <div className="ml-auto flex items-center gap-1">
          <Button asChild variant="ghost" size="icon" className="md:hidden">
            <Link to="/busca" search={{ q: "" }} aria-label="Buscar">
              <Search />
            </Link>
          </Button>
        </div>
        <div className="relative ml-1 md:ml-auto">
          <button
            type="button"
            onClick={() => setAccountOpen((value) => !value)}
            className="focus-ring flex items-center gap-2 rounded-full p-1.5 pr-2 transition-colors hover:bg-secondary"
            aria-expanded={accountOpen}
            aria-label="Abrir menu da conta"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="size-9 rounded-full object-cover" />
            ) : (
              <span className="flex size-9 items-center justify-center rounded-full bg-primary font-display text-lg font-semibold text-primary-foreground">
                {initial}
              </span>
            )}
            <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{name}</span>
            <ChevronDown className="size-4 text-muted-foreground" />
          </button>
          {accountOpen && (
            <div className="paper-card absolute right-0 top-14 w-64 p-3 animate-fade-up">
              <p className="truncate px-2 text-sm font-medium">{name}</p>
              <p className="mt-0.5 truncate px-2 text-xs text-muted-foreground">{user?.email}</p>
              <div className="my-3 vintage-divider" />
              <Link
                to="/configuracoes"
                onClick={() => setAccountOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm hover:bg-secondary"
              >
                <Settings className="size-4" />
                Minha conta
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm text-destructive hover:bg-destructive/10"
              >
                <LogOut className="size-4" />
                Sair da conta
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="relative z-10 px-4 pb-12 pt-7 sm:px-7 lg:ml-64 lg:px-10 lg:pt-9">
        {children}
      </main>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-foreground/35 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
        >
          <div className="h-full w-[min(20rem,88vw)] bg-sidebar shadow-2xl animate-fade-up">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-3 top-4"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
            >
              <X />
            </Button>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
          <button
            className="absolute inset-y-0 right-0 w-[calc(100%-min(20rem,88vw))]"
            onClick={() => setMobileOpen(false)}
            aria-label="Fechar menu"
          />
        </div>
      )}
    </div>
  );
}
