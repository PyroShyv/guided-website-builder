import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckSquare2,
  EyeOff,
  Flame,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Music,
  PenLine,
  Plus,
  Quote,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { SignedImage } from "@/components/signed-image";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useUser } from "@/hooks/use-user";
import { useCustomization, useSaveCustomization } from "@/hooks/use-customization";
import {
  getProfile,
  listFavorites,
  listGoals,
  listHabitLogs,
  listHabits,
  listMemories,
  listTasks,
  moveWidget,
  parseWidgets,
  serializeWidgets,
  widgetLabels,
  type Habit,
  type Task,
  type WidgetConfig,
} from "@/lib/data";
import { greeting, quoteOfTheDay, spotifyEmbedUrl } from "@/lib/theme";
import { favoritePhrase } from "@/lib/favorites";
import { currentStreak, dateKey } from "@/lib/habits";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { title: "Início — Meu Cantinho" },
      {
        name: "description",
        content: "Sua página inicial pessoal com tarefas, metas, lembranças e música.",
      },
      { property: "og:title", content: "Meu Cantinho — Início" },
      { property: "og:description", content: "Seu espaço pessoal, do seu jeito." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const priorityStyles: Record<string, string> = {
  alta: "bg-destructive/10 text-destructive",
  media: "bg-warning/25 text-warning-foreground",
  baixa: "bg-success/10 text-success",
};

function HomePage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const [editing, setEditing] = useState(false);
  const { data: profile } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => getProfile(userId),
    enabled: Boolean(userId),
  });
  const { data: customization, isLoading } = useCustomization(userId);
  const { save } = useSaveCustomization(userId, 400);
  const widgets = customization ? parseWidgets(customization.layout_config) : [];
  const visible = widgets.filter((widget) => widget.visible);
  const hidden = widgets.filter((widget) => !widget.visible);
  const name = profile?.name || (user?.user_metadata?.["name"] as string | undefined) || "";
  const today = new Date();

  function changeWidgets(next: WidgetConfig[]) {
    save({ layout_config: serializeWidgets(next) });
  }
  function moveVisible(widget: WidgetConfig, direction: -1 | 1) {
    const target = visible[visible.indexOf(widget) + direction];
    if (!target) return;
    changeWidgets(moveWidget(widgets, widgets.indexOf(widget), widgets.indexOf(target)));
  }
  const update = (widget: WidgetConfig, changes: Partial<WidgetConfig>) =>
    changeWidgets(widgets.map((item) => (item.id === widget.id ? { ...item, ...changes } : item)));

  return (
    <div className="mx-auto max-w-7xl animate-fade-up">
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">
            {new Intl.DateTimeFormat("pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(today)}
          </p>
          <h1 className="mt-2 font-display text-5xl font-semibold tracking-tight sm:text-6xl">
            {greeting(today)}
            {name ? `, ${name.split(" ")[0]}` : ""}! <span className="text-accent">♡</span>
          </h1>
          <p className="handwritten mt-2 text-xl text-muted-foreground">{quoteOfTheDay(today)}</p>
        </div>
        <Button
          variant={editing ? "default" : "outline"}
          className="self-start rounded-full lg:self-auto"
          onClick={() => setEditing((value) => !value)}
        >
          <LayoutGrid />
          {editing ? "Concluir" : "Organizar widgets"}
        </Button>
      </section>

      <nav className="mt-7 flex flex-wrap gap-2.5" aria-label="Atalhos">
        <Shortcut to="/diario" icon={<PenLine className="size-4" />} label="Nova nota" />
        <Shortcut to="/tarefas" icon={<CheckSquare2 className="size-4" />} label="Nova tarefa" />
        <Shortcut to="/metas" icon={<Target className="size-4" />} label="Nova meta" />
        <Shortcut to="/lembrancas" icon={<ImageIcon className="size-4" />} label="Adicionar foto" />
      </nav>

      {editing && hidden.length > 0 && (
        <div className="paper-card mt-6 flex flex-wrap items-center gap-2 p-4">
          <span className="mr-1 text-sm text-muted-foreground">Adicionar de volta:</span>
          {hidden.map((widget) => (
            <Button
              key={widget.id}
              size="sm"
              variant="secondary"
              className="rounded-full"
              onClick={() => update(widget, { visible: true })}
            >
              <Plus />
              {widgetLabels[widget.id]}
            </Button>
          ))}
        </div>
      )}

      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          [1, 2, 3].map((item) => (
            <div key={item} className="h-64 animate-pulse rounded-2xl bg-secondary/70" />
          ))
        ) : visible.length === 0 ? (
          <div className="paper-card col-span-full p-8 text-center">
            <p className="font-display text-2xl font-semibold">Sua página está vazia</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Use “Organizar widgets” para trazer seus cartões de volta.
            </p>
          </div>
        ) : (
          visible.map((widget, index) => (
            <div
              key={widget.id}
              className={cn(
                "relative",
                widget.size === "wide" ? "md:col-span-2" : "md:col-span-1",
                editing &&
                  "rounded-[1.75rem] ring-2 ring-primary/30 ring-offset-4 ring-offset-background",
              )}
            >
              {editing && (
                <div className="absolute -top-3 right-3 z-10 flex gap-0.5 rounded-full border border-border bg-card p-0.5 shadow-md">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    disabled={index === 0}
                    onClick={() => moveVisible(widget, -1)}
                    aria-label={`Mover ${widgetLabels[widget.id]} para antes`}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    disabled={index === visible.length - 1}
                    onClick={() => moveVisible(widget, 1)}
                    aria-label={`Mover ${widgetLabels[widget.id]} para depois`}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    onClick={() =>
                      update(widget, { size: widget.size === "wide" ? "narrow" : "wide" })
                    }
                    aria-label={widget.size === "wide" ? "Deixar estreito" : "Deixar largo"}
                  >
                    {widget.size === "wide" ? <Minimize2 /> : <Maximize2 />}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive"
                    onClick={() => update(widget, { visible: false })}
                    aria-label={`Ocultar ${widgetLabels[widget.id]}`}
                  >
                    <EyeOff />
                  </Button>
                </div>
              )}
              <WidgetBody
                id={widget.id}
                userId={userId}
                spotifyUrl={customization?.spotify_url ?? null}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Shortcut({
  to,
  icon,
  label,
}: {
  to: "/diario" | "/tarefas" | "/metas" | "/lembrancas";
  icon: ReactNode;
  label: string;
}) {
  return (
    <Link
      to={to}
      search={{ q: "", create: true }}
      className="focus-ring flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
    >
      {icon}
      {label}
    </Link>
  );
}

function Card({
  title,
  icon,
  link,
  children,
  className,
}: {
  title: string;
  icon: ReactNode;
  link?:
    | { to: "/tarefas" | "/metas" | "/lembrancas" | "/habitos" | "/favoritos"; label: string }
    | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("paper-card flex h-full flex-col p-5", className)}>
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <span className="text-primary">{icon}</span>
          {title}
        </h2>
        {link && (link.to === "/habitos" || link.to === "/favoritos") && (
          <Link
            to={link.to}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
          >
            {link.label}
            <ArrowRight className="size-3.5" />
          </Link>
        )}
        {link && link.to !== "/habitos" && link.to !== "/favoritos" && (
          <Link
            to={link.to}
            search={{ q: "", create: false }}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
          >
            {link.label}
            <ArrowRight className="size-3.5" />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

function WidgetBody({
  id,
  userId,
  spotifyUrl,
}: {
  id: string;
  userId: string;
  spotifyUrl: string | null;
}) {
  switch (id) {
    case "tasks":
      return <TasksWidget userId={userId} />;
    case "goals":
      return <GoalsWidget userId={userId} />;
    case "memories":
      return <MemoriesWidget userId={userId} />;
    case "habits":
      return <HabitsWidget userId={userId} />;
    case "music":
      return <MusicWidget url={spotifyUrl} />;
    case "quote":
      return <QuoteWidget userId={userId} />;
    default:
      return null;
  }
}

function Loading() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-9 animate-pulse rounded-lg bg-secondary/70" />
      ))}
    </div>
  );
}
function Failed() {
  return <p className="text-sm text-destructive">Não foi possível carregar. Atualize a página.</p>;
}

function TasksWidget({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const {
    data: tasks = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["tasks", userId],
    queryFn: () => listTasks(userId),
    enabled: Boolean(userId),
  });
  const pending = tasks.filter((task) => !task.completed).slice(0, 5);
  async function complete(task: Task) {
    const { error } = await supabase
      .from("tasks")
      .update({ completed: true })
      .eq("id", task.id)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível concluir a tarefa.");
      return;
    }
    toast.success("Tarefa concluída!");
    await queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
  }
  return (
    <Card
      title="Minhas tarefas"
      icon={<CheckSquare2 className="size-4" />}
      link={{ to: "/tarefas", label: "Ver todas" }}
    >
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <Failed />
      ) : pending.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma pendência. Aproveite o momento! ♡</p>
      ) : (
        <ul className="space-y-1.5">
          {pending.map((task) => (
            <li key={task.id} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
              <button
                type="button"
                onClick={() => complete(task)}
                className="focus-ring flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-primary/45 hover:bg-primary/10"
                aria-label={`Concluir ${task.title}`}
              >
                <Check className="size-3 opacity-0 hover:opacity-100" />
              </button>
              <span className="min-w-0 flex-1 truncate text-sm">{task.title}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[0.65rem] font-semibold capitalize",
                  priorityStyles[task.priority],
                )}
              >
                {task.priority === "media" ? "média" : task.priority}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function GoalsWidget({ userId }: { userId: string }) {
  const {
    data: goals = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["goals", userId],
    queryFn: () => listGoals(userId),
    enabled: Boolean(userId),
  });
  const active = goals.filter((goal) => !goal.completed).slice(0, 3);
  return (
    <Card
      title="Minhas metas"
      icon={<Target className="size-4" />}
      link={{ to: "/metas", label: "Ver todas" }}
    >
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <Failed />
      ) : active.length === 0 ? (
        <p className="text-sm text-muted-foreground">Que tal escrever um sonho para começar?</p>
      ) : (
        <ul className="space-y-4">
          {active.map((goal) => (
            <li key={goal.id} className="flex items-center gap-3">
              <SignedImage path={goal.image_path} alt="" className="size-12 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{goal.title}</span>
                  <span className="text-xs text-muted-foreground">{goal.progress}%</span>
                </div>
                <Progress
                  value={goal.progress}
                  className="mt-1.5 h-1.5"
                  aria-label={`Progresso de ${goal.title}`}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function MemoriesWidget({ userId }: { userId: string }) {
  const {
    data: memories = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["memories", userId],
    queryFn: () => listMemories(userId),
    enabled: Boolean(userId),
  });
  const latest = memories.slice(0, 4);
  return (
    <Card
      title="Minhas lembranças"
      icon={<ImageIcon className="size-4" />}
      link={{ to: "/lembrancas", label: "Ver todas" }}
    >
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <Failed />
      ) : latest.length === 0 ? (
        <p className="text-sm text-muted-foreground">Suas fotos especiais aparecerão aqui.</p>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {latest.map((memory) => (
            <SignedImage
              key={memory.id}
              path={memory.image_path}
              alt={memory.title}
              className="aspect-square w-full rounded-xl"
            />
          ))}
        </div>
      )}
    </Card>
  );
}

function MusicWidget({ url }: { url: string | null }) {
  const embed = spotifyEmbedUrl(url);
  return (
    <Card title="Música" icon={<Music className="size-4" />}>
      {embed ? (
        <iframe
          title="Player do Spotify"
          src={embed}
          className="h-[152px] w-full rounded-xl border-0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      ) : (
        <div className="flex flex-1 flex-col items-start justify-center gap-3">
          <p className="text-sm text-muted-foreground">
            Escolha uma playlist do Spotify para ouvir enquanto organiza o dia.
          </p>
          <Button asChild size="sm" variant="secondary" className="rounded-full">
            <Link to="/personalizar">Escolher música</Link>
          </Button>
        </div>
      )}
    </Card>
  );
}

function QuoteWidget({ userId }: { userId: string }) {
  const { data: favorites } = useQuery({
    queryKey: ["favorites", userId],
    queryFn: () => listFavorites(userId),
    enabled: Boolean(userId),
  });
  // Se os favoritos não carregarem, mostra a frase do dia padrão em vez de um erro.
  const phrases = (favorites ?? [])
    .filter((item) => item.type === "frase" && item.content.trim())
    .map((item) => item.content);
  const fromFavorites = phrases.length > 0;
  return (
    <Card
      title={fromFavorites ? "Frase favorita" : "Frase do dia"}
      icon={<Quote className="size-4" />}
      link={{ to: "/favoritos", label: fromFavorites ? "Favoritos" : "Guardar frases" }}
    >
      <blockquote className="handwritten flex flex-1 items-center text-3xl leading-tight">
        “{favoritePhrase(phrases, quoteOfTheDay())}”
      </blockquote>
    </Card>
  );
}

function HabitsWidget({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const today = dateKey(new Date());
  const habits = useQuery({
    queryKey: ["habits", userId],
    queryFn: () => listHabits(userId),
    enabled: Boolean(userId),
  });
  const logs = useQuery({
    queryKey: ["habit-logs", userId],
    queryFn: () => listHabitLogs(userId),
    enabled: Boolean(userId),
  });
  const list = (habits.data ?? []).slice(0, 5);
  const daysOf = (habit: Habit) =>
    (logs.data ?? []).filter((log) => log.habit_id === habit.id).map((log) => log.completed_at);
  async function toggle(habit: Habit, done: boolean) {
    const { error } = done
      ? await supabase
          .from("habit_logs")
          .delete()
          .eq("habit_id", habit.id)
          .eq("completed_at", today)
          .eq("user_id", userId)
      : await supabase
          .from("habit_logs")
          .insert({ habit_id: habit.id, user_id: userId, completed_at: today });
    if (error) {
      toast.error("Não foi possível atualizar o hábito.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["habit-logs", userId] });
  }
  return (
    <Card
      title="Meus hábitos"
      icon={<Flame className="size-4" />}
      link={{ to: "/habitos", label: "Ver todos" }}
    >
      {habits.isLoading || logs.isLoading ? (
        <Loading />
      ) : habits.isError || logs.isError ? (
        <Failed />
      ) : list.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Cadastre um hábito e acompanhe sua sequência. ♡
        </p>
      ) : (
        <ul className="space-y-1.5">
          {list.map((habit) => {
            const days = daysOf(habit);
            const done = days.includes(today);
            return (
              <li key={habit.id} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
                <button
                  type="button"
                  onClick={() => toggle(habit, done)}
                  aria-pressed={done}
                  aria-label={`${done ? "Desmarcar" : "Marcar"} ${habit.name} hoje`}
                  className={cn(
                    "focus-ring flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-primary/45 text-primary-foreground",
                    done && "border-primary bg-primary",
                  )}
                >
                  {done && <Check className="size-3.5" />}
                </button>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-sm",
                    done && "line-through opacity-60",
                  )}
                >
                  {habit.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {currentStreak(days, today)} d
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
