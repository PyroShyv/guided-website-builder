import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CheckSquare2, Heart, Image, Repeat, Search, Target } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Input } from "@/components/ui/input";
import { useUser } from "@/hooks/use-user";
import {
  listDiaryEntries,
  listFavorites,
  listGoals,
  listHabits,
  listMemories,
  listTasks,
} from "@/lib/data";
import { matches } from "@/lib/search";
import { favoriteTypeLabels, type FavoriteType } from "@/lib/schemas";

export const Route = createFileRoute("/_authenticated/busca")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Buscar — Meu Cantinho" },
      { name: "description", content: "Encontre notas, tarefas, metas e lembranças." },
    ],
  }),
  component: SearchPage,
});

function formatDate(date: string | null) {
  return date
    ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).format(
        new Date(`${date}T12:00:00`),
      )
    : "";
}

function SearchPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const { q } = Route.useSearch();
  const navigate = useNavigate();
  const [value, setValue] = useState(q);
  useEffect(() => setValue(q), [q]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (value !== q) navigate({ to: "/busca", search: { q: value }, replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [value, q, navigate]);

  const enabled = Boolean(userId);
  const tasks = useQuery({
    queryKey: ["tasks", userId],
    queryFn: () => listTasks(userId),
    enabled,
  });
  const diary = useQuery({
    queryKey: ["diary", userId],
    queryFn: () => listDiaryEntries(userId),
    enabled,
  });
  const goals = useQuery({
    queryKey: ["goals", userId],
    queryFn: () => listGoals(userId),
    enabled,
  });
  const memories = useQuery({
    queryKey: ["memories", userId],
    queryFn: () => listMemories(userId),
    enabled,
  });
  // Favoritos e hábitos são complementares: se não carregarem, a busca segue com o resto.
  const favorites = useQuery({
    queryKey: ["favorites", userId],
    queryFn: () => listFavorites(userId),
    enabled,
  });
  const habits = useQuery({
    queryKey: ["habits", userId],
    queryFn: () => listHabits(userId),
    enabled,
  });
  const loading = tasks.isLoading || diary.isLoading || goals.isLoading || memories.isLoading;
  const failed = tasks.isError || diary.isError || goals.isError || memories.isError;

  const results = useMemo(() => {
    if (!q.trim()) return null;
    return {
      diary: (diary.data ?? []).filter((entry) => matches(`${entry.title} ${entry.content}`, q)),
      tasks: (tasks.data ?? []).filter((task) =>
        matches(`${task.title} ${task.description} ${task.category}`, q),
      ),
      goals: (goals.data ?? []).filter((goal) => matches(`${goal.title} ${goal.description}`, q)),
      memories: (memories.data ?? []).filter((memory) =>
        matches(`${memory.title} ${memory.description}`, q),
      ),
      favorites: (favorites.data ?? []).filter((item) =>
        matches(`${item.title} ${item.content}`, q),
      ),
      habits: (habits.data ?? []).filter((habit) =>
        matches(`${habit.name} ${habit.description}`, q),
      ),
    };
  }, [q, diary.data, tasks.data, goals.data, memories.data, favorites.data, habits.data]);
  const total = results
    ? results.diary.length +
      results.tasks.length +
      results.goals.length +
      results.memories.length +
      results.favorites.length +
      results.habits.length
    : 0;

  return (
    <div className="mx-auto max-w-4xl animate-fade-up">
      <PageHeader
        eyebrow="Encontre o que guardou"
        title="Buscar"
        description="Procure em todo o seu cantinho: diário, tarefas, metas, lembranças, hábitos e favoritos."
      />
      <div className="relative mt-8">
        <Search
          className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="O que você procura?"
          aria-label="Termo de busca"
          className="soft-field h-12 rounded-full pl-11 text-base"
        />
      </div>
      <div className="mt-8">
        {!results ? (
          <EmptyState
            icon={Search}
            title="Digite algo para começar"
            description="Uma palavra do título, da descrição ou do texto já basta."
          />
        ) : loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-20 animate-pulse rounded-2xl bg-secondary/70" />
            ))}
          </div>
        ) : failed ? (
          <div className="paper-card p-6 text-sm text-destructive">
            Não foi possível buscar agora. Atualize a página para tentar novamente.
          </div>
        ) : total === 0 ? (
          <EmptyState
            icon={Search}
            title="Nada encontrado"
            description={`Nenhum resultado para “${q}”. Tente outra palavra.`}
          />
        ) : (
          <div className="space-y-8">
            <p className="text-sm text-muted-foreground">
              {total} {total === 1 ? "resultado" : "resultados"} para “{q}”
            </p>
            <Group
              title="Diário"
              icon={<BookOpen className="size-4" />}
              items={results.diary.map((entry) => ({
                id: entry.id,
                title: entry.title || "Sem título",
                detail: formatDate(entry.entry_date),
                link: (
                  <Link
                    to="/diario"
                    search={{ q, create: false }}
                    className="absolute inset-0"
                    aria-label={`Abrir ${entry.title}`}
                  />
                ),
              }))}
            />
            <Group
              title="Tarefas"
              icon={<CheckSquare2 className="size-4" />}
              items={results.tasks.map((task) => ({
                id: task.id,
                title: task.title,
                detail: task.completed ? "Concluída" : `Pendente · ${task.category}`,
                link: (
                  <Link
                    to="/tarefas"
                    search={{ q, create: false }}
                    className="absolute inset-0"
                    aria-label={`Abrir ${task.title}`}
                  />
                ),
              }))}
            />
            <Group
              title="Metas"
              icon={<Target className="size-4" />}
              items={results.goals.map((goal) => ({
                id: goal.id,
                title: goal.title,
                detail: `${goal.progress}% concluída`,
                link: (
                  <Link
                    to="/metas"
                    search={{ q, create: false }}
                    className="absolute inset-0"
                    aria-label={`Abrir ${goal.title}`}
                  />
                ),
              }))}
            />
            <Group
              title="Lembranças"
              icon={<Image className="size-4" />}
              items={results.memories.map((memory) => ({
                id: memory.id,
                title: memory.title,
                detail: formatDate(memory.memory_date),
                link: (
                  <Link
                    to="/lembrancas"
                    search={{ q, create: false }}
                    className="absolute inset-0"
                    aria-label={`Abrir ${memory.title}`}
                  />
                ),
              }))}
            />
            <Group
              title="Hábitos"
              icon={<Repeat className="size-4" />}
              items={results.habits.map((habit) => ({
                id: habit.id,
                title: habit.name,
                detail: habit.description || "Hábito",
                link: (
                  <Link
                    to="/habitos"
                    className="absolute inset-0"
                    aria-label={`Abrir ${habit.name}`}
                  />
                ),
              }))}
            />
            <Group
              title="Favoritos"
              icon={<Heart className="size-4" />}
              items={results.favorites.map((item) => ({
                id: item.id,
                title: item.title,
                detail: favoriteTypeLabels[item.type as FavoriteType] ?? item.type,
                link: (
                  <Link
                    to="/favoritos"
                    className="absolute inset-0"
                    aria-label={`Abrir ${item.title}`}
                  />
                ),
              }))}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Group({
  title,
  icon,
  items,
}: {
  title: string;
  icon: ReactNode;
  items: { id: string; title: string; detail: string; link: ReactNode }[];
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
        <span className="text-primary">{icon}</span>
        {title}
      </h2>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <article key={item.id} className="paper-card paper-card-hover relative p-4">
            <h3 className="font-display text-lg font-semibold">{item.title}</h3>
            <p className="text-xs text-muted-foreground">{item.detail}</p>
            {item.link}
          </article>
        ))}
      </div>
    </section>
  );
}
