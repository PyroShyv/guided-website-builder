import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Heart, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { FavoriteDialog } from "@/components/favorite-dialog";
import { SignedImage } from "@/components/signed-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@/hooks/use-user";
import { listFavorites, type Favorite } from "@/lib/data";
import { favoriteTypeLabels, favoriteTypes, type FavoriteType } from "@/lib/schemas";
import { matches } from "@/lib/search";
import { removeImage } from "@/lib/upload";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/favoritos")({
  head: () => ({
    meta: [
      { title: "Favoritos — Meu Cantinho" },
      { name: "description", content: "Frases, imagens, links e ideias que inspiram você." },
      { property: "og:title", content: "Favoritos — Meu Cantinho" },
      { property: "og:description", content: "Tudo o que inspira você, num só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Favorite | null>(null);
  const [filter, setFilter] = useState<"todos" | FavoriteType>("todos");
  const [query, setQuery] = useState("");
  const {
    data: favorites = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["favorites", userId],
    queryFn: () => listFavorites(userId),
    enabled: Boolean(userId),
  });
  const filtered = useMemo(
    () =>
      favorites.filter(
        (item) =>
          (filter === "todos" || item.type === filter) &&
          matches(`${item.title} ${item.content}`, query),
      ),
    [favorites, filter, query],
  );

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }
  async function remove(item: Favorite) {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("id", item.id)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível excluir o favorito.");
      return;
    }
    if (item.image_path) await removeImage(item.image_path).catch(() => undefined);
    toast.success("Favorito excluído.");
    await queryClient.invalidateQueries({ queryKey: ["favorites", userId] });
  }

  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <PageHeader
        eyebrow="Seu mural de inspirações"
        title="Favoritos"
        description="Frases, imagens, links, ideias e referências para voltar sempre que quiser."
        action={
          <Button onClick={openNew} className="rounded-full">
            <Plus />
            Novo favorito
          </Button>
        }
      />
      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar nos seus favoritos..."
            className="soft-field h-11 rounded-full pl-10"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-3xl border border-border bg-card p-1">
          {(["todos", ...favoriteTypes] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                filter === item
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              {item === "todos" ? "Todos" : favoriteTypeLabels[item]}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6">
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-44 animate-pulse rounded-2xl bg-secondary/70" />
            ))}
          </div>
        ) : isError ? (
          <div className="paper-card p-6 text-sm text-destructive">
            Não foi possível carregar seus favoritos. Atualize a página para tentar novamente.
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Heart}
            title={favorites.length ? "Nenhum favorito encontrado" : "Seu mural está vazio"}
            description={
              favorites.length
                ? "Tente mudar a busca ou o filtro selecionado."
                : "Guarde sua primeira frase, imagem ou ideia favorita."
            }
            actionLabel={favorites.length ? undefined : "Guardar primeiro favorito"}
            onAction={favorites.length ? undefined : openNew}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="paper-card paper-card-hover flex flex-col overflow-hidden"
              >
                {item.type === "imagem" && item.image_path && (
                  <SignedImage
                    path={item.image_path}
                    alt={item.title}
                    className="aspect-[16/10] w-full"
                  />
                )}
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <span className="w-fit rounded-full bg-secondary px-2.5 py-0.5 text-[0.65rem] font-semibold">
                    {favoriteTypeLabels[item.type as FavoriteType] ?? item.type}
                  </span>
                  <h2 className="mt-2 font-display text-xl font-semibold">{item.title}</h2>
                  {item.type === "link" && /^https?:\/\//i.test(item.content) ? (
                    <a
                      href={item.content}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 flex items-center gap-1 break-all text-sm text-primary underline-offset-4 hover:underline"
                    >
                      <ExternalLink className="size-3.5 shrink-0" />
                      {item.content}
                    </a>
                  ) : (
                    item.content && (
                      <p
                        className={cn(
                          "mt-1 whitespace-pre-line text-sm text-muted-foreground",
                          item.type === "frase" && "font-display text-lg italic text-foreground",
                        )}
                      >
                        {item.content}
                      </p>
                    )
                  )}
                  <div className="mt-auto flex justify-end gap-1 pt-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditing(item);
                        setDialogOpen(true);
                      }}
                      aria-label={`Editar ${item.title}`}
                    >
                      <Pencil />
                    </Button>
                    <ConfirmDelete
                      title="Excluir este favorito?"
                      description="Essa ação não poderá ser desfeita."
                      onConfirm={() => remove(item)}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:bg-destructive/10"
                          aria-label={`Excluir ${item.title}`}
                        >
                          <Trash2 />
                        </Button>
                      }
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {userId && (
        <FavoriteDialog
          userId={userId}
          favorite={editing}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </div>
  );
}
