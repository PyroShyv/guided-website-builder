import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
import { removeImage } from "@/lib/upload";
import { matches } from "@/lib/search";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/favoritos")({
  validateSearch: (search: Record<string, unknown>) => ({ q: typeof search["q"] === "string" ? search["q"] : "", create: [search["new"], search["create"]].some((value) => value === true || value === "true") }),
  head: () => ({ meta: [{ title: "Favoritos — Meu Cantinho" }, { name: "description", content: "Guarde frases, links, imagens, ideias e inspirações em um lugar só seu." }, { property: "og:title", content: "Favoritos — Meu Cantinho" }, { property: "og:description", content: "Sua coleção particular de inspirações." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: FavoritesPage,
});

const filters = [{ id: "todos", label: "Todos" }, { id: "frase", label: "Frases" }, { id: "link", label: "Links" }, { id: "imagem", label: "Imagens" }, { id: "ideia", label: "Ideias" }, { id: "inspiracao", label: "Inspirações" }] as const;
type Filter = (typeof filters)[number]["id"];
const typeLabels: Record<string, string> = { frase: "Frase", link: "Link", imagem: "Imagem", ideia: "Ideia", inspiracao: "Inspiração" };

function FavoritesPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(search.create);
  const [editing, setEditing] = useState<Favorite | null>(null);
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState(search.q);
  const { data: favorites = [], isLoading, isError } = useQuery({ queryKey: ["favorites", userId], queryFn: () => listFavorites(userId), enabled: Boolean(userId) });
  const filtered = useMemo(() => favorites.filter((favorite) => (filter === "todos" || favorite.type === filter) && matches(`${favorite.title} ${favorite.content}`, query)), [favorites, filter, query]);

  function openNew() { setEditing(null); setDialogOpen(true); }
  async function remove(favorite: Favorite) {
    const { error } = await supabase.from("favorites").delete().eq("id", favorite.id).eq("user_id", userId);
    if (error) { toast.error("Não foi possível excluir o favorito."); return; }
    await removeImage(favorite.image_path).catch(() => undefined);
    toast.success("Favorito excluído.");
    await queryClient.invalidateQueries({ queryKey: ["favorites", userId] });
  }

  return <div className="mx-auto max-w-6xl animate-fade-up"><PageHeader eyebrow="Coisas que inspiram você" title="Favoritos" description="Frases, links, imagens, ideias e referências guardadas com carinho." action={<Button onClick={openNew} className="rounded-full"><Plus />Novo favorito</Button>} /><div className="mt-8 space-y-4"><div className="relative"><Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar nos seus favoritos..." className="soft-field h-11 rounded-full pl-10" /></div><div className="flex flex-wrap gap-2">{filters.map((item) => <button key={item.id} onClick={() => setFilter(item.id)} className={cn("rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors", filter === item.id ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground hover:bg-secondary")}>{item.label}</button>)}</div></div><div className="mt-6">{isLoading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-secondary/70" />)}</div> : isError ? <div className="paper-card p-6 text-sm text-destructive">Não foi possível carregar seus favoritos. Atualize a página para tentar novamente.</div> : filtered.length === 0 ? <EmptyState icon={Bookmark} title={favorites.length ? "Nenhum favorito encontrado" : "Sua coleção começa aqui"} description={favorites.length ? "Tente mudar a busca ou o filtro selecionado." : "Guarde uma frase, um link ou uma imagem que você queira reencontrar."} actionLabel={favorites.length ? undefined : "Criar primeiro favorito"} onAction={favorites.length ? undefined : openNew} /> : <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((favorite) => <article key={favorite.id} className="paper-card paper-card-hover overflow-hidden">{favorite.image_path && <SignedImage path={favorite.image_path} alt={favorite.title} className="aspect-[16/10] w-full" />}<div className="p-5"><div className="flex items-start justify-between gap-3"><span className="rounded-full bg-secondary px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">{typeLabels[favorite.type]}</span><div className="-mr-2 -mt-2 flex"><Button variant="ghost" size="icon" onClick={() => { setEditing(favorite); setDialogOpen(true); }} aria-label={`Editar ${favorite.title}`}><Pencil /></Button><ConfirmDelete title="Excluir este favorito?" description="O conteúdo e a imagem associada serão apagados para sempre." onConfirm={() => remove(favorite)} trigger={<Button variant="ghost" size="icon" className="text-destructive" aria-label={`Excluir ${favorite.title}`}><Trash2 /></Button>} /></div></div><h2 className="mt-3 font-display text-2xl font-semibold leading-tight">{favorite.title}</h2>{favorite.type === "link" ? <a href={favorite.content} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-start gap-2 break-all text-sm leading-6 text-primary hover:underline"><ExternalLink className="mt-1 size-4 shrink-0" />{favorite.content}</a> : favorite.content && <p className={cn("mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground", favorite.type === "frase" && "font-display text-xl italic text-foreground")}>{favorite.type === "frase" ? `“${favorite.content}”` : favorite.content}</p>}</div></article>)}</div>}</div>{userId && <FavoriteDialog userId={userId} favorite={editing} open={dialogOpen} onOpenChange={setDialogOpen} />}</div>;
}
