import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Check, Heart, Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImagePicker } from "@/components/image-picker";
import { useUser } from "@/hooks/use-user";
import { listDiaryEntries, type DiaryEntry } from "@/lib/data";
import { removeImage, uploadImage } from "@/lib/upload";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/diario")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    create: [search["new"], search["create"]].some((value) => value === true || value === "true"),
  }),
  head: () => ({
    meta: [
      { title: "Diário pessoal — Meu Cantinho" },
      {
        name: "description",
        content: "Escreva, pesquise e favorite os capítulos da sua história.",
      },
      { property: "og:title", content: "Diário pessoal — Meu Cantinho" },
      { property: "og:description", content: "Seus pensamentos, guardados com privacidade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DiaryPage,
});

function localToday() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function DiaryPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const {
    data: entries = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["diary", userId],
    queryFn: () => listDiaryEntries(userId),
    enabled: Boolean(userId),
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [entryDate, setEntryDate] = useState(localToday);
  const [favorite, setFavorite] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [query, setQuery] = useState(search.q);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [oldestFirst, setOldestFirst] = useState(false);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [photoTouched, setPhotoTouched] = useState(false);
  // Foto enviada que ainda não foi salva na entrada; é apagada se a pessoa desistir.
  const pendingUpload = useRef<string | null>(null);
  // Foto que está gravada no banco para a entrada aberta.
  const savedImage = useRef<string | null>(null);
  const revision = useRef(0);
  const initialized = useRef(false);

  function discardPending() {
    if (pendingUpload.current) void removeImage(pendingUpload.current).catch(() => undefined);
    pendingUpload.current = null;
  }
  function selectEntry(entry: DiaryEntry) {
    discardPending();
    revision.current += 1;
    setImagePath(entry.image_path);
    savedImage.current = entry.image_path;
    setPhotoTouched(false);
    setSelectedId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setEntryDate(entry.entry_date);
    setFavorite(entry.is_favorite);
    setDirty(false);
    setSaveStatus("saved");
  }
  function newEntry() {
    discardPending();
    revision.current += 1;
    setImagePath(null);
    savedImage.current = null;
    setPhotoTouched(false);
    setSelectedId(null);
    setTitle("");
    setContent("");
    setEntryDate(localToday());
    setFavorite(false);
    setDirty(false);
    setSaveStatus("saved");
  }
  useEffect(() => {
    if (!initialized.current && entries.length > 0 && !search.create) {
      initialized.current = true;
      selectEntry(entries[0]!);
    }
    // Roda uma vez (initialized); selectEntry só usa estado e refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, search.create]);
  useEffect(() => {
    if (!dirty || !userId || (!title.trim() && !content.trim())) return;
    const currentRevision = ++revision.current;
    const timer = window.setTimeout(async () => {
      setSaveStatus("saving");
      const payload = {
        title: title.trim() || "Sem título",
        content,
        entry_date: entryDate,
        is_favorite: favorite,
        user_id: userId,
        // Só envia a foto quando ela mudou, para não depender da coluna em entradas sem foto.
        ...(photoTouched ? { image_path: imagePath } : {}),
      };
      const { data, error } = selectedId
        ? await supabase
            .from("diary_entries")
            .update(payload)
            .eq("id", selectedId)
            .eq("user_id", userId)
            .select("id")
            .single()
        : await supabase.from("diary_entries").insert(payload).select("id").single();
      if (currentRevision !== revision.current) return;
      if (error) {
        setSaveStatus("error");
        return;
      }
      if (!selectedId) setSelectedId(data.id);
      if (photoTouched) {
        const previous = savedImage.current;
        if (previous && previous !== imagePath) await removeImage(previous).catch(() => undefined);
        savedImage.current = imagePath;
        pendingUpload.current = null;
        setPhotoTouched(false);
      }
      setDirty(false);
      setSaveStatus("saved");
      await queryClient.invalidateQueries({ queryKey: ["diary", userId] });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    dirty,
    title,
    content,
    entryDate,
    favorite,
    imagePath,
    photoTouched,
    selectedId,
    userId,
    queryClient,
  ]);

  const filtered = useMemo(
    () =>
      entries
        .filter(
          (entry) =>
            (!favoritesOnly || entry.is_favorite) &&
            `${entry.title} ${entry.content}`.toLowerCase().includes(query.toLowerCase()),
        )
        .sort((a, b) =>
          oldestFirst
            ? a.entry_date.localeCompare(b.entry_date)
            : b.entry_date.localeCompare(a.entry_date),
        ),
    [entries, favoritesOnly, query, oldestFirst],
  );
  function changeValue(setter: (value: string) => void, value: string) {
    setter(value);
    setDirty(true);
  }
  async function choosePhoto(file: File | null) {
    if (!file || !userId) return;
    try {
      const path = await uploadImage(userId, file);
      discardPending();
      pendingUpload.current = path;
      setImagePath(path);
      setPhotoTouched(true);
      setDirty(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a foto.");
    }
  }
  function clearPhoto() {
    discardPending();
    setImagePath(null);
    setPhotoTouched(true);
    setDirty(true);
  }
  async function toggleFavorite() {
    const next = !favorite;
    setFavorite(next);
    if (selectedId) {
      const { error } = await supabase
        .from("diary_entries")
        .update({ is_favorite: next })
        .eq("id", selectedId)
        .eq("user_id", userId);
      if (error) {
        setFavorite(!next);
        toast.error("Não foi possível favoritar esta entrada.");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["diary", userId] });
    } else setDirty(true);
  }
  async function remove() {
    if (!selectedId) return;
    revision.current += 1;
    const { error } = await supabase
      .from("diary_entries")
      .delete()
      .eq("id", selectedId)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível excluir esta entrada.");
      return;
    }
    if (savedImage.current) await removeImage(savedImage.current).catch(() => undefined);
    toast.success("Entrada excluída.");
    newEntry();
    await queryClient.invalidateQueries({ queryKey: ["diary", userId] });
  }

  return (
    <div className="mx-auto max-w-7xl animate-fade-up">
      <PageHeader
        eyebrow="Sua história, capítulo por capítulo"
        title="Diário pessoal"
        description="Escreva sem pressa. Suas palavras são salvas automaticamente e vistas apenas por você."
        action={
          <Button onClick={newEntry} className="rounded-full">
            <Plus />
            Nova entrada
          </Button>
        }
      />
      <div className="mt-8 grid gap-5 lg:grid-cols-[21rem_1fr]">
        <aside className="paper-card max-h-[46rem] overflow-hidden p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar nas suas palavras..."
              className="soft-field rounded-full pl-9"
            />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <button
              onClick={() => setFavoritesOnly((value) => !value)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs",
                favoritesOnly
                  ? "bg-accent/25 text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <Star className={cn("size-3.5", favoritesOnly && "fill-accent text-accent")} />
              Favoritas
            </button>
            <button
              onClick={() => setOldestFirst((value) => !value)}
              className="text-xs text-primary hover:underline"
            >
              {oldestFirst ? "Mais recentes" : "Mais antigas"}
            </button>
          </div>
          <div className="custom-scrollbar mt-4 max-h-[35rem] space-y-2 overflow-y-auto pr-1">
            {isLoading ? (
              [1, 2, 3].map((item) => (
                <div key={item} className="h-24 animate-pulse rounded-xl bg-secondary" />
              ))
            ) : isError ? (
              <p className="p-3 text-sm text-destructive">Não foi possível carregar o diário.</p>
            ) : filtered.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm leading-6 text-muted-foreground">
                Nenhuma entrada encontrada.
                <br />
                Que tal escrever uma nova?
              </p>
            ) : (
              filtered.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => selectEntry(entry)}
                  className={cn(
                    "w-full rounded-xl border p-3.5 text-left transition-colors",
                    selectedId === entry.id
                      ? "border-primary/35 bg-secondary"
                      : "border-transparent hover:bg-secondary/60",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="line-clamp-1 font-display text-lg font-semibold">
                      {entry.title || "Sem título"}
                    </h2>
                    {entry.is_favorite && (
                      <Star className="size-4 shrink-0 fill-accent text-accent" />
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                    {entry.content || "Uma página em branco..."}
                  </p>
                  <time className="mt-2 block text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                    {new Intl.DateTimeFormat("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(`${entry.entry_date}T12:00:00`))}
                  </time>
                </button>
              ))
            )}
          </div>
        </aside>
        <section className="paper-card relative min-h-[38rem] overflow-hidden p-5 sm:p-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent/40 via-primary/50 to-accent/40" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {saveStatus === "saving" ? (
                <>
                  <span className="size-2 animate-pulse rounded-full bg-warning" />
                  Salvando...
                </>
              ) : saveStatus === "error" ? (
                <span className="text-destructive">
                  Não foi possível salvar. Continue escrevendo para tentar novamente.
                </span>
              ) : (
                <>
                  <Check className="size-3.5 text-success" />
                  {selectedId ? "Tudo salvo" : "Nova página"}
                </>
              )}
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleFavorite}
                aria-label={favorite ? "Remover dos favoritos" : "Favoritar entrada"}
              >
                <Star className={cn(favorite && "fill-accent text-accent")} />
              </Button>
              {selectedId && (
                <ConfirmDelete
                  title="Excluir esta página?"
                  description="O texto desta entrada será apagado para sempre."
                  onConfirm={remove}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      aria-label="Excluir entrada"
                    >
                      <Trash2 />
                    </Button>
                  }
                />
              )}
            </div>
          </div>
          <Input
            value={entryDate}
            onChange={(event) => changeValue(setEntryDate, event.target.value)}
            type="date"
            className="mt-6 h-8 w-auto border-0 bg-transparent px-0 text-xs uppercase tracking-wider text-muted-foreground shadow-none focus-visible:ring-0"
          />
          <input
            value={title}
            onChange={(event) => changeValue(setTitle, event.target.value)}
            placeholder="Dê um título a este momento..."
            className="mt-4 w-full border-0 bg-transparent font-display text-4xl font-semibold text-foreground outline-none placeholder:text-muted-foreground/55 sm:text-5xl"
            aria-label="Título da entrada"
          />
          <div className="my-5 vintage-divider" />
          <ImagePicker
            label="Foto da entrada (opcional)"
            currentPath={imagePath}
            file={null}
            onFileChange={choosePhoto}
            onClear={imagePath ? clearPhoto : undefined}
            aspect="aspect-[16/9]"
            className="mb-6"
          />
          <Textarea
            value={content}
            onChange={(event) => changeValue(setContent, event.target.value)}
            placeholder="Hoje eu quero lembrar que..."
            className="min-h-[22rem] resize-none border-0 bg-transparent p-0 font-display text-xl leading-9 shadow-none focus-visible:ring-0 sm:text-2xl sm:leading-10"
            aria-label="Texto do diário"
          />
          <div className="mt-4 flex items-center justify-end gap-2 text-xs text-muted-foreground">
            <Heart className="size-3.5 text-accent" />
            Este espaço é só seu.
          </div>
        </section>
      </div>
      {entries.length === 0 && !isLoading && (
        <div className="sr-only">
          <EmptyState
            icon={BookOpen}
            title="Seu primeiro capítulo"
            description="Comece a escrever na página ao lado."
          />
        </div>
      )}
    </div>
  );
}
