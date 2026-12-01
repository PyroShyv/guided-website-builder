import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Check,
  CheckSquare2,
  ListFilter,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { TaskDialog } from "@/components/task-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@/hooks/use-user";
import { listTasks, type Task } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tarefas")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    create: [search["new"], search["create"]].some((value) => value === true || value === "true"),
  }),
  head: () => ({
    meta: [
      { title: "Tarefas e rotina — Meu Cantinho" },
      { name: "description", content: "Organize pendências, prioridades e prazos da sua rotina." },
      { property: "og:title", content: "Tarefas e rotina — Meu Cantinho" },
      { property: "og:description", content: "Sua rotina com mais leveza." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TasksPage,
});

const priorityStyles: Record<string, string> = {
  alta: "bg-destructive/10 text-destructive",
  media: "bg-warning/25 text-warning-foreground",
  baixa: "bg-success/10 text-success",
};

function TasksPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(search.create);
  const [editing, setEditing] = useState<Task | null>(null);
  const [filter, setFilter] = useState<"todas" | "pendentes" | "concluidas">("todas");
  const [query, setQuery] = useState(search.q);
  const {
    data: tasks = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["tasks", userId],
    queryFn: () => listTasks(userId),
    enabled: Boolean(userId),
  });
  const filtered = useMemo(
    () =>
      tasks.filter(
        (task) =>
          (filter === "todas" || (filter === "concluidas" ? task.completed : !task.completed)) &&
          `${task.title} ${task.description} ${task.category}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [tasks, filter, query],
  );
  const pendingCount = tasks.filter((task) => !task.completed).length;

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }
  async function toggle(task: Task) {
    const { error } = await supabase
      .from("tasks")
      .update({ completed: !task.completed })
      .eq("id", task.id)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível atualizar a tarefa.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
  }
  async function remove(task: Task) {
    const { error } = await supabase.from("tasks").delete().eq("id", task.id).eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível excluir a tarefa.");
      return;
    }
    toast.success("Tarefa excluída.");
    await queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
  }

  return (
    <div className="mx-auto max-w-6xl animate-fade-up">
      <PageHeader
        eyebrow="Um passo de cada vez"
        title="Tarefas e rotina"
        description={
          pendingCount
            ? `Você tem ${pendingCount} ${pendingCount === 1 ? "pendência" : "pendências"}. Escolha a próxima e siga no seu ritmo.`
            : "Tudo em dia por aqui. Que tal aproveitar um momento para você?"
        }
        action={
          <Button onClick={openNew} className="rounded-full">
            <Plus />
            Nova tarefa
          </Button>
        }
      />
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar nas suas tarefas..."
            className="soft-field h-11 rounded-full pl-10"
          />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
          <ListFilter className="ml-2 size-4 text-muted-foreground" />
          {(["todas", "pendentes", "concluidas"] as const).map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                filter === item
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              {item === "concluidas" ? "Concluídas" : item}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-24 animate-pulse rounded-2xl bg-secondary/70" />
            ))}
          </div>
        ) : isError ? (
          <div className="paper-card p-6 text-sm text-destructive">
            Não foi possível carregar suas tarefas. Atualize a página para tentar novamente.
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CheckSquare2}
            title={tasks.length ? "Nenhuma tarefa encontrada" : "Sua lista está leve"}
            description={
              tasks.length
                ? "Tente mudar a busca ou o filtro selecionado."
                : "Adicione sua primeira tarefa e transforme intenção em um pequeno passo."
            }
            actionLabel={tasks.length ? undefined : "Criar primeira tarefa"}
            onAction={tasks.length ? undefined : openNew}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((task) => (
              <article
                key={task.id}
                className={cn(
                  "paper-card paper-card-hover flex items-start gap-4 p-4 sm:items-center sm:p-5",
                  task.completed && "opacity-65",
                )}
              >
                <button
                  type="button"
                  onClick={() => toggle(task)}
                  className={cn(
                    "focus-ring mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-primary/45 text-primary-foreground transition-colors sm:mt-0",
                    task.completed && "border-primary bg-primary",
                  )}
                  aria-label={task.completed ? `Reabrir ${task.title}` : `Concluir ${task.title}`}
                >
                  {task.completed && <Check className="size-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      className={cn(
                        "font-display text-xl font-semibold",
                        task.completed && "line-through",
                      )}
                    >
                      {task.title}
                    </h2>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold capitalize",
                        priorityStyles[task.priority],
                      )}
                    >
                      {task.priority}
                    </span>
                  </div>
                  {task.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {task.description}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{task.category}</span>
                    {task.due_date && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="size-3.5" />
                        {new Intl.DateTimeFormat("pt-BR").format(
                          new Date(`${task.due_date}T12:00:00`),
                        )}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditing(task);
                      setDialogOpen(true);
                    }}
                    aria-label={`Editar ${task.title}`}
                  >
                    <Pencil />
                  </Button>
                  <ConfirmDelete
                    title="Excluir esta tarefa?"
                    description="Essa ação não poderá ser desfeita."
                    onConfirm={() => remove(task)}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:bg-destructive/10"
                        aria-label={`Excluir ${task.title}`}
                      >
                        <Trash2 />
                      </Button>
                    }
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {userId && (
        <TaskDialog userId={userId} task={editing} open={dialogOpen} onOpenChange={setDialogOpen} />
      )}
    </div>
  );
}
