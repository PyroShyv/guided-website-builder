import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { habitSchema } from "@/lib/schemas";
import type { Habit } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";

type Values = z.infer<typeof habitSchema>;
const emptyValues: Values = { name: "", description: "" };

export function HabitDialog({
  userId,
  habit,
  open,
  onOpenChange,
}: {
  userId: string;
  habit?: Habit | null | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(habitSchema), defaultValues: emptyValues });
  useEffect(() => {
    if (open) reset(habit ? { name: habit.name, description: habit.description } : emptyValues);
  }, [open, reset, habit]);

  async function onSubmit(values: Values) {
    const { error } = habit
      ? await supabase.from("habits").update(values).eq("id", habit.id).eq("user_id", userId)
      : await supabase.from("habits").insert({ ...values, user_id: userId });
    if (error) {
      toast.error("Não foi possível salvar o hábito. Tente novamente.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["habits", userId] });
    toast.success(habit ? "Hábito atualizado." : "Hábito criado.");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {habit ? "Editar hábito" : "Novo hábito"}
          </DialogTitle>
          <DialogDescription>Pequenas repetições constroem grandes mudanças.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <Label htmlFor="habit-name">Hábito</Label>
            <Input
              id="habit-name"
              className="soft-field mt-2 h-11 rounded-xl"
              placeholder="Ex.: Beber 2 litros de água"
              {...register("name")}
            />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div>
            <Label htmlFor="habit-description">
              Detalhes <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="habit-description"
              className="soft-field mt-2 min-h-20 rounded-xl"
              placeholder="Quando e como você quer praticar?"
              {...register("description")}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : habit ? "Salvar alterações" : "Criar hábito"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
