import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderPlus, Image as ImageIcon, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { SignedImage } from "@/components/signed-image";
import { AlbumDialog, MemoryDialog } from "@/components/memory-dialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useUser } from "@/hooks/use-user";
import { listAlbums, listMemories, type Album, type Memory } from "@/lib/data";
import { removeImage } from "@/lib/upload";
import { matches } from "@/lib/search";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/lembrancas")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    create: [search["new"], search["create"]].some((value) => value === true || value === "true"),
  }),
  head: () => ({
    meta: [
      { title: "Lembranças — Meu Cantinho" },
      { name: "description", content: "Guarde fotos e histórias especiais em álbuns privados." },
      { property: "og:title", content: "Lembranças — Meu Cantinho" },
      { property: "og:description", content: "Momentos bonitos merecem um lugar especial." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MemoriesPage,
});

const ALL = "all";
const NONE = "none";
function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function MemoriesPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const [albumFilter, setAlbumFilter] = useState<string>(ALL);
  const [query, setQuery] = useState(search.q);
  const [memoryDialog, setMemoryDialog] = useState(search.create);
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [albumDialog, setAlbumDialog] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [viewing, setViewing] = useState<Memory | null>(null);
  const memories = useQuery({
    queryKey: ["memories", userId],
    queryFn: () => listMemories(userId),
    enabled: Boolean(userId),
  });
  const albums = useQuery({
    queryKey: ["albums", userId],
    queryFn: () => listAlbums(userId),
    enabled: Boolean(userId),
  });
  const allMemories = useMemo(() => memories.data ?? [], [memories.data]);
  const allAlbums = useMemo(() => albums.data ?? [], [albums.data]);
  const selectedAlbum = allAlbums.find((album) => album.id === albumFilter) ?? null;
  const filtered = useMemo(
    () =>
      allMemories.filter(
        (memory) =>
          (albumFilter === ALL ||
            (albumFilter === NONE ? !memory.album_id : memory.album_id === albumFilter)) &&
          matches(`${memory.title} ${memory.description}`, query),
      ),
    [allMemories, albumFilter, query],
  );

  function openNewMemory() {
    setEditingMemory(null);
    setMemoryDialog(true);
  }
  async function removeMemory(memory: Memory) {
    const { error } = await supabase
      .from("memories")
      .delete()
      .eq("id", memory.id)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível excluir a lembrança.");
      return;
    }
    await removeImage(memory.image_path).catch(() => undefined);
    setViewing(null);
    toast.success("Lembrança excluída.");
    await queryClient.invalidateQueries({ queryKey: ["memories", userId] });
  }
  async function removeAlbum(album: Album) {
    const { error } = await supabase
      .from("albums")
      .delete()
      .eq("id", album.id)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível excluir o álbum.");
      return;
    }
    setAlbumFilter(ALL);
    toast.success("Álbum excluído. As fotos continuam em Lembranças.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["albums", userId] }),
      queryClient.invalidateQueries({ queryKey: ["memories", userId] }),
    ]);
  }

  const chip = (value: string, label: string, count: number) => (
    <button
      key={value}
      onClick={() => setAlbumFilter(value)}
      className={cn(
        "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
        albumFilter === value
          ? "bg-primary text-primary-foreground"
          : "bg-card text-muted-foreground hover:bg-secondary",
      )}
    >
      {label} <span className="opacity-70">{count}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <PageHeader
        eyebrow="Momentos para guardar"
        title="Minhas lembranças"
        description="Suas fotos ficam privadas: só você consegue vê-las."
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setEditingAlbum(null);
                setAlbumDialog(true);
              }}
            >
              <FolderPlus />
              Novo álbum
            </Button>
            <Button onClick={openNewMemory} className="rounded-full">
              <Plus />
              Nova lembrança
            </Button>
          </div>
        }
      />
      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar lembranças..."
            className="soft-field h-11 rounded-full pl-10"
          />
        </div>
        <div className="custom-scrollbar flex gap-2 overflow-x-auto pb-1">
          {chip(ALL, "Todas", allMemories.length)}
          {chip(NONE, "Sem álbum", allMemories.filter((memory) => !memory.album_id).length)}
          {allAlbums.map((album) =>
            chip(
              album.id,
              album.title,
              allMemories.filter((memory) => memory.album_id === album.id).length,
            ),
          )}
        </div>
      </div>
      {selectedAlbum && (
        <div className="paper-card mt-5 flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">{selectedAlbum.title}</h2>
            {selectedAlbum.description && (
              <p className="text-sm text-muted-foreground">{selectedAlbum.description}</p>
            )}
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingAlbum(selectedAlbum);
                setAlbumDialog(true);
              }}
            >
              <Pencil />
              Editar álbum
            </Button>
            <ConfirmDelete
              title="Excluir este álbum?"
              description="O álbum será apagado, mas as fotos continuarão guardadas em Lembranças, sem álbum."
              onConfirm={() => removeAlbum(selectedAlbum)}
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10"
                >
                  <Trash2 />
                  Excluir
                </Button>
              }
            />
          </div>
        </div>
      )}
      <div className="mt-6">
        {memories.isLoading || albums.isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="aspect-square animate-pulse rounded-2xl bg-secondary/70" />
            ))}
          </div>
        ) : memories.isError || albums.isError ? (
          <div className="paper-card p-6 text-sm text-destructive">
            Não foi possível carregar suas lembranças. Atualize a página para tentar novamente.
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title={allMemories.length ? "Nenhuma lembrança aqui" : "Seu primeiro momento"}
            description={
              allMemories.length
                ? "Tente outra busca ou escolha outro álbum."
                : "Guarde uma foto especial com a história por trás dela."
            }
            actionLabel={allMemories.length && !selectedAlbum ? undefined : "Adicionar foto"}
            onAction={allMemories.length && !selectedAlbum ? undefined : openNewMemory}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((memory) => (
              <article
                key={memory.id}
                className="paper-card paper-card-hover group overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setViewing(memory)}
                  className="focus-ring block w-full text-left"
                  aria-label={`Ver ${memory.title}`}
                >
                  <SignedImage
                    path={memory.image_path}
                    alt={memory.title}
                    className="aspect-square w-full"
                  />
                </button>
                <div className="p-3.5">
                  <h2 className="line-clamp-1 font-display text-lg font-semibold">
                    {memory.title}
                  </h2>
                  <time className="text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                    {formatDate(memory.memory_date)}
                  </time>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      <Dialog
        open={Boolean(viewing)}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      >
        <DialogContent className="max-h-[94vh] max-w-3xl overflow-y-auto rounded-3xl p-0">
          {viewing && (
            <>
              <SignedImage
                path={viewing.image_path}
                alt={viewing.title}
                className="max-h-[60vh] w-full rounded-t-3xl object-contain"
              />
              <div className="p-6">
                <DialogTitle className="font-display text-3xl">{viewing.title}</DialogTitle>
                <DialogDescription className="mt-1 text-xs uppercase tracking-wider">
                  {formatDate(viewing.memory_date)}
                  {viewing.album_id &&
                    ` · ${allAlbums.find((album) => album.id === viewing.album_id)?.title ?? ""}`}
                </DialogDescription>
                {viewing.description && (
                  <p className="mt-4 whitespace-pre-line leading-7">{viewing.description}</p>
                )}
                <div className="mt-6 flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditingMemory(viewing);
                      setViewing(null);
                      setMemoryDialog(true);
                    }}
                  >
                    <Pencil />
                    Editar
                  </Button>
                  <ConfirmDelete
                    title="Excluir esta lembrança?"
                    description="A foto e o texto serão apagados para sempre."
                    onConfirm={() => removeMemory(viewing)}
                    trigger={
                      <Button
                        variant="outline"
                        className="text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 />
                        Excluir
                      </Button>
                    }
                  />
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      {userId && (
        <MemoryDialog
          userId={userId}
          memory={editingMemory}
          albums={allAlbums}
          defaultAlbumId={selectedAlbum?.id}
          open={memoryDialog}
          onOpenChange={setMemoryDialog}
        />
      )}
      {userId && (
        <AlbumDialog
          userId={userId}
          album={editingAlbum}
          open={albumDialog}
          onOpenChange={setAlbumDialog}
          onSaved={(id) => {
            if (!editingAlbum) setAlbumFilter(id);
          }}
        />
      )}
    </div>
  );
}
