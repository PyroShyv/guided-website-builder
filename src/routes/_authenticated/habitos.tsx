import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Flame, Pencil, Plus, Repeat2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDelete } from "@/components/confirm-delete";
import { HabitDialog } from "@/components/habit-dialog";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { listHabitLogs, listHabits, type Habit } from "@/lib/data";
import { habitStreak, localDateValue, recentDates } from "@/lib/habits";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/habitos")({
  validateSearch: (search: Record<string, unknown>) => ({ create: [search["new"], search["create"]].some((value) => value === true || value === "true") }),
  head: () => ({ meta: [{ title: "Hábitos — Meu Cantinho" }, { name: "description", content: "Construa constância diária e acompanhe seu histórico e sequência de dias." }, { property: "og:title", content: "Hábitos — Meu Cantinho" }, { property: "og:description", content: "Pequenas escolhas, uma rotina com mais sentido." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: HabitsPage,
});

function HabitsPage() {
  const { data: user } = useUser();
  const userId = user?.id ?? "";
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(Route.useSearch().create);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const habitsQuery = useQuery({ queryKey: ["habits", userId], queryFn: () => listHabits(userId), enabled: Boolean(userId) });
  const logsQuery = useQuery({ queryKey: ["habit-logs", userId], queryFn: () => listHabitLogs(userId), enabled: Boolean(userId) });
  const habits = habitsQuery.data ?? [];
  const logs = logsQuery.data ?? [];
  const today = localDateValue();
  const dates = recentDates(7, today);
  const completedToday = new Set(logs.filter((log) => log.completed_at === today).map((log) => log.habit_id)).size;

  function openNew() { setEditing(null); setDialogOpen(true); }
  async function refresh() {
    await Promise.all([queryClient.invalidateQueries({ queryKey: ["habits", userId] }), queryClient.invalidateQueries({ queryKey: ["habit-logs", userId] })]);
  }
  async function toggleDay(habitId: string, date: string) {
    const key = `${habitId}:${date}`;
    if (pendingKey) return;
    setPendingKey(key);
    const existing = logs.find((log) => log.habit_id === habitId && log.completed_at === date);
    const { error } = existing
      ? await supabase.from("habit_logs").delete().eq("id", existing.id).eq("user_id", userId)
      : await supabase.from("habit_logs").insert({ habit_id: habitId, user_id: userId, completed_at: date });
    setPendingKey(null);
    if (error) { toast.error("Não foi possível atualizar este dia."); return; }
    await queryClient.invalidateQueries({ queryKey: ["habit-logs", userId] });
  }
  async function remove(habit: Habit) {
    const { error } = await supabase.from("habits").delete().eq("id", habit.id).eq("user_id", userId);
    if (error) { toast.error("Não foi possível excluir o hábito."); return; }
    toast.success("Hábito e histórico excluídos.");
    await refresh();
  }

  return <div className="mx-auto max-w-6xl animate-fade-up"><PageHeader eyebrow="Constância com gentileza" title="Hábitos" description={habits.length ? `${completedToday} de ${habits.length} ${habits.length === 1 ? "hábito realizado" : "hábitos realizados"} hoje. Cada dia conta.` : "Escolha pequenas práticas e acompanhe sua constância, sem cobrança."} action={<Button onClick={openNew} className="rounded-full"><Plus />Novo hábito</Button>} /><div className="mt-8">{habitsQuery.isLoading || logsQuery.isLoading ? <div className="grid gap-5 md:grid-cols-2">{[1, 2].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-secondary/70" />)}</div> : habitsQuery.isError || logsQuery.isError ? <div className="paper-card p-6 text-sm text-destructive">Não foi possível carregar seus hábitos. Atualize a página para tentar novamente.</div> : habits.length === 0 ? <EmptyState icon={Repeat2} title="Seu primeiro hábito" description="Leitura, hidratação, estudos ou qualquer prática que faça bem para você." actionLabel="Criar primeiro hábito" onAction={openNew} /> : <div className="grid gap-5 md:grid-cols-2">{habits.map((habit) => {
    const ownLogs = logs.filter((log) => log.habit_id === habit.id);
    const completed = new Set(ownLogs.map((log) => log.completed_at));
    const streak = habitStreak(ownLogs.map((log) => log.completed_at), today);
    return <article key={habit.id} className="paper-card paper-card-hover p-5 sm:p-6"><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><h2 className="font-display text-2xl font-semibold">{habit.name}</h2>{habit.description && <p className="mt-1 text-sm leading-6 text-muted-foreground">{habit.description}</p>}</div><div className="flex shrink-0"><Button variant="ghost" size="icon" onClick={() => { setEditing(habit); setDialogOpen(true); }} aria-label={`Editar ${habit.name}`}><Pencil /></Button><ConfirmDelete title="Excluir este hábito?" description="O hábito e todo o seu histórico serão apagados para sempre." onConfirm={() => remove(habit)} trigger={<Button variant="ghost" size="icon" className="text-destructive" aria-label={`Excluir ${habit.name}`}><Trash2 /></Button>} /></div></div><div className="mt-5 flex items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2 text-sm"><Flame className="size-4 text-accent" /><strong>{streak}</strong><span className="text-muted-foreground">{streak === 1 ? "dia em sequência" : "dias em sequência"}</span><span className="ml-auto text-xs text-muted-foreground">{ownLogs.length} {ownLogs.length === 1 ? "registro" : "registros"}</span></div><div className="mt-5 grid grid-cols-7 gap-1.5">{dates.map((date) => { const done = completed.has(date); const day = new Date(`${date}T12:00:00`); return <button key={date} type="button" disabled={pendingKey !== null} onClick={() => toggleDay(habit.id, date)} aria-pressed={done} aria-label={`${done ? "Desmarcar" : "Marcar"} ${habit.name} em ${new Intl.DateTimeFormat("pt-BR").format(day)}`} className={cn("focus-ring flex min-w-0 flex-col items-center gap-1.5 rounded-xl border py-2 text-[0.65rem] transition-colors", done ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-secondary", date === today && !done && "border-primary/60")}><span className="uppercase">{new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(day).replace(".", "").slice(0, 3)}</span><span className="font-semibold">{day.getDate()}</span>{done && <Check className="size-3" />}</button>; })}</div><Button className="mt-5 w-full rounded-full" variant={completed.has(today) ? "outline" : "default"} disabled={pendingKey !== null} onClick={() => toggleDay(habit.id, today)}><Check />{completed.has(today) ? "Feito hoje — desmarcar" : "Marcar como feito hoje"}</Button></article>;
  })}</div>}</div>{userId && <HabitDialog userId={userId} habit={editing} open={dialogOpen} onOpenChange={setDialogOpen} />}</div>;
}
