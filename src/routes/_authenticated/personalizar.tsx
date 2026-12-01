import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Check, Loader2, Music, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { ImagePicker } from "@/components/image-picker";
import { WidgetEditor } from "@/components/widget-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUser } from "@/hooks/use-user";
import { useCustomization, useSaveCustomization, type SaveStatus } from "@/hooks/use-customization";
import { defaultWidgets, parseWidgets, serializeWidgets } from "@/lib/data";
import {
  contrastRatio,
  fonts,
  isThemeId,
  spotifyEmbedUrl,
  themes,
  type FontId,
  type ThemeId,
} from "@/lib/theme";
import { removeImage, uploadImage } from "@/lib/upload";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/personalizar")({
  head: () => ({
    meta: [
      { title: "Personalizar — Meu Cantinho" },
      {
        name: "description",
        content: "Escolha temas, cores, fontes e a disposição do seu espaço.",
      },
      { property: "og:title", content: "Personalizar — Meu Cantinho" },
      { property: "og:description", content: "Deixe seu espaço com a sua cara." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CustomizePage,
});

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="paper-card p-5 sm:p-7">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function StatusBadge({ status }: { status: SaveStatus }) {
  if (status === "saving")
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />
        Salvando...
      </span>
    );
  if (status === "error")
    return (
      <span className="flex items-center gap-1.5 text-xs text-destructive">
        <AlertTriangle className="size-3.5" />
        Não foi possível salvar
      </span>
    );
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Check className="size-3.5 text-success" />
      Tudo salvo
    </span>
  );
}

function CustomizePage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const { data: customization, isLoading, isError } = useCustomization(userId);
  const { save, status } = useSaveCustomization(userId);
  const [spotify, setSpotify] = useState("");
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  useEffect(() => {
    setSpotify(customization?.spotify_url ?? "");
  }, [customization?.spotify_url]);

  if (isLoading)
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-48 animate-pulse rounded-2xl bg-secondary/70" />
        ))}
      </div>
    );
  if (isError || !customization)
    return (
      <div className="paper-card mx-auto max-w-5xl p-6 text-sm text-destructive">
        Não foi possível carregar sua personalização. Atualize a página para tentar novamente.
      </div>
    );

  const theme: ThemeId = isThemeId(customization.theme) ? customization.theme : "vintage";
  const background = themes[theme].background;
  const primaryContrast = contrastRatio(customization.primary_color, background);
  const widgets = parseWidgets(customization.layout_config);

  function chooseTheme(id: ThemeId) {
    save({ theme: id, primary_color: themes[id].primary, secondary_color: themes[id].secondary });
  }
  function saveSpotify() {
    const value = spotify.trim();
    if (value && !spotifyEmbedUrl(value)) {
      toast.error("Cole o link de uma música, álbum ou playlist do Spotify.");
      return;
    }
    if (value !== (customization?.spotify_url ?? "")) save({ spotify_url: value || null });
  }
  async function changeWallpaper(file: File | null) {
    if (!file || !customization) return;
    setWallpaperBusy(true);
    try {
      const path = await uploadImage(userId, file);
      const old = customization.background_path;
      save({ background_path: path });
      if (old) await removeImage(old).catch(() => undefined);
      toast.success("Papel de parede atualizado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a imagem.");
    } finally {
      setWallpaperBusy(false);
    }
  }
  async function clearWallpaper() {
    if (!customization?.background_path) return;
    const old = customization.background_path;
    save({ background_path: null });
    await removeImage(old).catch(() => undefined);
  }

  return (
    <div className="mx-auto max-w-5xl animate-fade-up">
      <PageHeader
        eyebrow="Do seu jeito"
        title="Personalize seu cantinho"
        description="Tudo o que você muda aqui aparece na hora e fica salvo na sua conta."
        action={<StatusBadge status={status} />}
      />
      <div className="mt-8 space-y-6">
        <Section
          title="Tema"
          description="Escolha o clima do seu espaço. As cores voltam ao padrão do tema escolhido."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(themes) as ThemeId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => chooseTheme(id)}
                aria-pressed={theme === id}
                className={cn(
                  "focus-ring overflow-hidden rounded-2xl border-2 text-left transition-all",
                  theme === id
                    ? "border-primary shadow-md"
                    : "border-border hover:border-primary/40",
                )}
              >
                <div
                  className="flex h-20 items-end gap-1.5 p-3"
                  style={{ background: themes[id].background }}
                >
                  <span
                    className="size-7 rounded-full border border-black/10"
                    style={{ background: themes[id].primary }}
                  />
                  <span
                    className="size-7 rounded-full border border-black/10"
                    style={{ background: themes[id].secondary }}
                  />
                </div>
                <div className="bg-card p-3">
                  <p className="font-display text-lg font-semibold">{themes[id].label}</p>
                  <p className="text-xs leading-5 text-muted-foreground">
                    {themes[id].description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </Section>

        <Section
          title="Cores e fonte"
          description="Ajuste a cor principal (botões e destaques) e a cor de detalhe."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <ColorField
              label="Cor principal"
              value={customization.primary_color}
              onChange={(value) => save({ primary_color: value })}
            />
            <ColorField
              label="Cor de detalhe"
              value={customization.secondary_color}
              onChange={(value) => save({ secondary_color: value })}
            />
          </div>
          {primaryContrast < 3 && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning/20 p-3 text-sm text-warning-foreground">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />A cor principal está muito
              parecida com o fundo do tema e pode ficar difícil de ler. Experimente um tom mais{" "}
              {theme === "dark-academia" ? "claro" : "escuro"}.
            </p>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={() =>
              save({
                primary_color: themes[theme].primary,
                secondary_color: themes[theme].secondary,
              })
            }
          >
            <RotateCcw />
            Voltar às cores do tema
          </Button>
          <div className="mt-6">
            <Label>Fonte dos títulos</Label>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {(Object.keys(fonts) as FontId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => save({ font_family: id })}
                  aria-pressed={customization.font_family === id}
                  className={cn(
                    "focus-ring rounded-2xl border-2 bg-card p-4 text-left",
                    customization.font_family === id
                      ? "border-primary"
                      : "border-border hover:border-primary/40",
                  )}
                >
                  <span className="block text-3xl" style={{ fontFamily: fonts[id].stack }}>
                    Aa
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {fonts[id].label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section
          title="Papel de parede"
          description="Uma imagem de fundo suave para todas as páginas. Ela fica clareada para não atrapalhar a leitura."
        >
          <div className="max-w-md">
            <ImagePicker
              label={wallpaperBusy ? "Enviando..." : "Imagem de fundo"}
              currentPath={customization.background_path}
              file={null}
              onFileChange={(file) => void changeWallpaper(file)}
              onClear={customization.background_path ? () => void clearWallpaper() : undefined}
              aspect="aspect-[16/9]"
            />
          </div>
        </Section>

        <Section
          title="Música"
          description="Cole o link de uma música, álbum ou playlist do Spotify para tocar no widget de música."
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Music className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={spotify}
                onChange={(event) => setSpotify(event.target.value)}
                onBlur={saveSpotify}
                onKeyDown={(event) => {
                  if (event.key === "Enter") saveSpotify();
                }}
                placeholder="https://open.spotify.com/playlist/..."
                aria-label="Link do Spotify"
                className="soft-field h-11 rounded-full pl-10"
              />
            </div>
            <Button variant="secondary" className="rounded-full" onClick={saveSpotify}>
              Salvar link
            </Button>
          </div>
        </Section>

        <Section
          title="Página inicial"
          description="Mostre, esconda, mude o tamanho e arraste os widgets para escolher a ordem."
        >
          <WidgetEditor
            widgets={widgets}
            onChange={(next) => save({ layout_config: serializeWidgets(next) })}
          />
          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={() => save({ layout_config: serializeWidgets(defaultWidgets) })}
          >
            <RotateCcw />
            Restaurar layout padrão
          </Button>
        </Section>
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-2 flex items-center gap-3">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          aria-label={label}
          className="size-11 cursor-pointer rounded-xl border border-border bg-card p-1"
        />
        <Input
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (/^#[0-9a-fA-F]{6}$/.test(event.target.value))
              onChange(event.target.value.toUpperCase());
          }}
          aria-label={`${label} em hexadecimal`}
          className="soft-field h-11 w-32 rounded-xl font-mono uppercase"
          maxLength={7}
        />
      </div>
    </div>
  );
}
