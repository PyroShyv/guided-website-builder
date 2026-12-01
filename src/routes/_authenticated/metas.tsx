import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Check, Pencil, Plus, Search, Target, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { GoalDialog } from "@/components/goal-dialog";
import { SignedImage } from "@/components/signed-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useUser } from "@/hooks/use-user";
import { listGoals, type Goal } from "@/lib/data";
import { removeImage } from "@/lib/upload";
import { matches } from "@/lib/search";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/metas")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    create: [search["new"], search["create"]].some((value) => value === true || value === "true"),
  }),
  head: () => ({
    meta: [
      { title: "Metas e sonhos — Meu Cantinho" },
      { name: "description", content: "Acompanhe o progresso dos seus objetivos e sonhos." },
      { property: "og:title", content: "Metas e sonhos — Meu Cantinho" },
      { property: "og:description", content: "Cada pequeno passo conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GoalsPage,
});

function deadlineLabel(goal: Goal): { text: string; late: boolean } | null {
  if (!goal.deadline) return null;
  const date = new Date(`${goal.deadline}T12:00:00`);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const days = Math.round((date.getTime() - today.getTime()) / 86_400_000);
  const formatted = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
  if (goal.completed) return { text: formatted, late: false };
  if (days < 0) return { text: `${formatted} · prazo passou`, late: true };
  if (days === 0) return { text: "Prazo é hoje", late: false };
  return { text: `${formatted} · faltam ${days} ${days === 1 ? "dia" : "dias"}`, late: false };
}

function GoalsPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(search.create);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [filter, setFilter] = useState<"andamento" | "concluidas" | "todas">("andamento");
  const [query, setQuery] = useState(search.q);
  const {
    data: goals = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["goals", userId],
    queryFn: () => listGoals(userId),
    enabled: Boolean(userId),
  });
  const filtered = useMemo(
    () =>
      goals.filter(
        (goal) =>
          (filter === "todas" || (filter === "concluidas" ? goal.completed : !goal.completed)) &&
          matches(`${goal.title} ${goal.description}`, query),
      ),
    [goals, filter, query],
  );
  const active = goals.filter((goal) => !goal.completed);
  const average = active.length
    ? Math.round(active.reduce((sum, goal) => sum + goal.progress, 0) / active.length)
    : 0;

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }
  async function update(
    goal: Goal,
    changes: Partial<Pick<Goal, "progress" | "completed">>,
    message?: string,
  ) {
    const { error } = await supabase
      .from("goals")
      .update(changes)
      .eq("id", goal.id)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível atualizar a meta.");
      return;
    }
    if (message) toast.success(message);
    await queryClient.invalidateQueries({ queryKey: ["goals", userId] });
  }
  async function remove(goal: Goal) {
    const { error } = await supabase.from("goals").delete().eq("id", goal.id).eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível excluir a meta.");
      return;
    }
    await removeImage(goal.image_path).catch(() => undefined);
    toast.success("Meta excluída.");
    await queryClient.invalidateQueries({ queryKey: ["goals", userId] });
  }

  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <PageHeader
        eyebrow="Sonhe, planeje, conquiste"
        title="Metas e sonhos"
        description={
          active.length
            ? `${active.length} ${active.length === 1 ? "meta em andamento" : "metas em andamento"}, com ${average}% de progresso médio.`
            : "Que sonho você quer começar a construir?"
        }
        action={
          <Button onClick={openNew} className="rounded-full">
            <Plus />
            Nova meta
          </Button>
        }
      />
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar nas suas metas..."
            className="soft-field h-11 rounded-full pl-10"
          />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
          {(
            [
              ["andamento", "Em andamento"],
              ["concluidas", "Concluídas"],
              ["todas", "Todas"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                filter === value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-80 animate-pulse rounded-2xl bg-secondary/70" />
            ))}
          </div>
        ) : isError ? (
          <div className="paper-card p-6 text-sm text-destructive">
            Não foi possível carregar suas metas. Atualize a página para tentar novamente.
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Target}
            title={goals.length ? "Nenhuma meta encontrada" : "Seu primeiro sonho"}
            description={
              goals.length
                ? "Tente mudar a busca ou o filtro selecionado."
                : "Escreva uma meta, escolha uma imagem que inspire e acompanhe cada passo."
            }
            actionLabel={goals.length ? undefined : "Criar primeira meta"}
            onAction={goals.length ? undefined : openNew}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((goal) => {
              const deadline = deadlineLabel(goal);
              return (
                <article
                  key={goal.id}
                  className={cn(
                    "paper-card paper-card-hover flex flex-col overflow-hidden",
                    goal.completed && "opacity-80",
                  )}
                >
                  <div className="relative">
                    <SignedImage
                      path={goal.image_path}
                      alt={`Imagem da meta ${goal.title}`}
                      className="aspect-[16/9] w-full"
                    />
                    {goal.completed && (
                      <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-success px-2.5 py-1 text-xs font-semibold text-success-foreground">
                        <Trophy className="size-3.5" />
                        Conquistada
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="font-display text-2xl font-semibold leading-tight">
                      {goal.title}
                    </h2>
                    {goal.description && (
                      <p className="mt-1.5 line-clamp-3 text-sm leading-6 text-muted-foreground">
                        {goal.description}
                      </p>
                    )}
                    {deadline && (
                      <p
                        className={cn(
                          "mt-3 flex items-center gap-1.5 text-xs",
                          deadline.late ? "text-destructive" : "text-muted-foreground",
                        )}
                      >
                        <CalendarDays className="size-3.5" />
                        {deadline.text}
                      </p>
                    )}
                    <div className="mt-auto pt-5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Progresso</span>
                        <span className="font-semibold text-primary">{goal.progress}%</span>
                      </div>
                      <Progress
                        value={goal.progress}
                        className="mt-2 h-2"
                        aria-label={`Progresso de ${goal.title}`}
                      />
                      <div className="mt-4 flex items-center gap-1">
                        {!goal.completed && goal.progress < 100 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full"
                            onClick={() => {
                              const next = Math.min(100, goal.progress + 10);
                              void update(
                                goal,
                                { progress: next, completed: next === 100 },
                                next === 100 ? "Meta conquistada! 🎉" : undefined,
                              );
                            }}
                          >
                            +10%
                          </Button>
                        )}
                        <Button
                          variant={goal.completed ? "outline" : "secondary"}
                          size="sm"
                          className="rounded-full"
                          onClick={() =>
                            update(
                              goal,
                              goal.completed
                                ? { completed: false }
                                : { completed: true, progress: 100 },
                              goal.completed ? "Meta reaberta." : "Meta conquistada! 🎉",
                            )
                          }
                        >
                          <Check />
                          {goal.completed ? "Reabrir" : "Concluir"}
                        </Button>
                        <div className="ml-auto flex">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditing(goal);
                              setDialogOpen(true);
                            }}
                            aria-label={`Editar ${goal.title}`}
                          >
                            <Pencil />
                          </Button>
                          <ConfirmDelete
                            title="Excluir esta meta?"
                            description="A meta e a imagem de referência serão apagadas para sempre."
                            onConfirm={() => remove(goal)}
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:bg-destructive/10"
                                aria-label={`Excluir ${goal.title}`}
                              >
                                <Trash2 />
                              </Button>
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      {userId && (
        <GoalDialog userId={userId} goal={editing} open={dialogOpen} onOpenChange={setDialogOpen} />
      )}
    </div>
  );
}
