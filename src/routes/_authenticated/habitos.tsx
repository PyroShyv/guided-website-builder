import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Flame, Pencil, Plus, Repeat, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { HabitDialog } from "@/components/habit-dialog";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { listHabitLogs, listHabits, type Habit } from "@/lib/data";
import { bestStreak, currentStreak, dateKey, lastDays } from "@/lib/habits";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/habitos")({
  head: () => ({
    meta: [
      { title: "Hábitos — Meu Cantinho" },
      { name: "description", content: "Registre seus hábitos e acompanhe sua sequência de dias." },
      { property: "og:title", content: "Hábitos — Meu Cantinho" },
      { property: "og:description", content: "Pequenas repetições, grandes mudanças." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HabitsPage,
});

const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "narrow" });
const fullDate = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function HabitsPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const today = dateKey(new Date());
  const days = useMemo(() => lastDays(today, 7), [today]);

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

  const daysByHabit = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const log of logs.data ?? []) {
      const list = map.get(log.habit_id) ?? [];
      list.push(log.completed_at);
      map.set(log.habit_id, list);
    }
    return map;
  }, [logs.data]);

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  async function toggleDay(habit: Habit, day: string, done: boolean) {
    const { error } = done
      ? await supabase
          .from("habit_logs")
          .delete()
          .eq("habit_id", habit.id)
          .eq("completed_at", day)
          .eq("user_id", userId)
      : await supabase
          .from("habit_logs")
          .insert({ habit_id: habit.id, user_id: userId, completed_at: day });
    if (error) {
      toast.error("Não foi possível atualizar o registro.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["habit-logs", userId] });
  }

  async function remove(habit: Habit) {
    const { error } = await supabase
      .from("habits")
      .delete()
      .eq("id", habit.id)
      .eq("user_id", userId);
    if (error) {
      toast.error("Não foi possível excluir o hábito.");
      return;
    }
    toast.success("Hábito excluído.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["habits", userId] }),
      queryClient.invalidateQueries({ queryKey: ["habit-logs", userId] }),
    ]);
  }

  const list = habits.data ?? [];
  const doneToday = list.filter((habit) => daysByHabit.get(habit.id)?.includes(today)).length;
  const isLoading = habits.isLoading || logs.isLoading;
  const isError = habits.isError || logs.isError;

  return (
    <div className="mx-auto max-w-5xl animate-fade-up">
      <PageHeader
        eyebrow="Um dia de cada vez"
        title="Hábitos"
        description={
          list.length
            ? `Hoje: ${doneToday} de ${list.length} ${list.length === 1 ? "hábito" : "hábitos"}. ${fullDate.format(new Date())}.`
            : "Cadastre o primeiro hábito e acompanhe sua sequência de dias."
        }
        action={
          <Button onClick={openNew} className="rounded-full">
            <Plus />
            Novo hábito
          </Button>
        }
      />
      <div className="mt-8">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-28 animate-pulse rounded-2xl bg-secondary/70" />
            ))}
          </div>
        ) : isError ? (
          <div className="paper-card p-6 text-sm text-destructive">
            Não foi possível carregar seus hábitos. Atualize a página para tentar novamente.
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={Repeat}
            title="Nenhum hábito ainda"
            description="Leitura, água, estudos... escolha algo pequeno e comece hoje."
            actionLabel="Criar primeiro hábito"
            onAction={openNew}
          />
        ) : (
          <div className="space-y-3">
            {list.map((habit) => {
              const done = daysByHabit.get(habit.id) ?? [];
              const doneSet = new Set(done);
              const streak = currentStreak(done, today);
              return (
                <article key={habit.id} className="paper-card paper-card-hover p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-xl font-semibold">{habit.name}</h2>
                      {habit.description && (
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {habit.description}
                        </p>
                      )}
                      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 font-medium text-foreground">
                          <Flame className="size-3.5 text-primary" />
                          {streak} {streak === 1 ? "dia seguido" : "dias seguidos"}
                        </span>
                        <span>Melhor sequência: {bestStreak(done)}</span>
                        <span>Total: {doneSet.size}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditing(habit);
                          setDialogOpen(true);
                        }}
                        aria-label={`Editar ${habit.name}`}
                      >
                        <Pencil />
                      </Button>
                      <ConfirmDelete
                        title="Excluir este hábito?"
                        description="O histórico de registros também será apagado. Essa ação não poderá ser desfeita."
                        onConfirm={() => remove(habit)}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10"
                            aria-label={`Excluir ${habit.name}`}
                          >
                            <Trash2 />
                          </Button>
                        }
                      />
                    </div>
                  </div>
                  <div
                    className="mt-4 flex gap-2"
                    role="group"
                    aria-label={`Últimos 7 dias de ${habit.name}`}
                  >
                    {days.map((day) => {
                      const checked = doneSet.has(day);
                      const isToday = day === today;
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(habit, day, checked)}
                          aria-pressed={checked}
                          aria-label={`${habit.name}, ${fullDate.format(new Date(`${day}T12:00:00`))}: ${checked ? "feito" : "não feito"}`}
                          className={cn(
                            "focus-ring flex size-10 flex-col items-center justify-center rounded-full border text-[0.65rem] font-medium transition-colors",
                            checked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-muted-foreground hover:bg-secondary",
                            isToday && !checked && "border-primary/60",
                          )}
                        >
                          {checked ? (
                            <Check className="size-4" />
                          ) : (
                            weekday.format(new Date(`${day}T12:00:00`)).toUpperCase()
                          )}
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      {userId && (
        <HabitDialog
          userId={userId}
          habit={editing}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </div>
  );
}
