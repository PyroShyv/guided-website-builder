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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { taskSchema } from "@/lib/schemas";
import type { Task } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";

type Values = z.infer<typeof taskSchema>;
const emptyValues: Values = {
  title: "",
  description: "",
  category: "Pessoal",
  priority: "media",
  due_date: "",
};

export function TaskDialog({
  userId,
  task,
  open,
  onOpenChange,
}: {
  userId: string;
  task?: Task | null | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(taskSchema), defaultValues: emptyValues });
  useEffect(() => {
    if (open)
      reset(
        task
          ? {
              title: task.title,
              description: task.description,
              category: task.category,
              priority: task.priority as Values["priority"],
              due_date: task.due_date ?? "",
            }
          : emptyValues,
      );
  }, [open, reset, task]);
  async function onSubmit(values: Values) {
    const payload = {
      title: values.title,
      description: values.description,
      category: values.category,
      priority: values.priority,
      due_date: values.due_date || null,
    };
    const { error } = task
      ? await supabase.from("tasks").update(payload).eq("id", task.id).eq("user_id", userId)
      : await supabase.from("tasks").insert({ ...payload, user_id: userId });
    if (error) {
      toast.error("Não foi possível salvar a tarefa. Tente novamente.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["tasks", userId] });
    toast.success(task ? "Tarefa atualizada." : "Tarefa criada.");
    onOpenChange(false);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {task ? "Editar tarefa" : "Nova tarefa"}
          </DialogTitle>
          <DialogDescription>
            Organize o que precisa ser feito, sem perder a leveza.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <Label htmlFor="task-title">Tarefa</Label>
            <Input
              id="task-title"
              className="soft-field mt-2 h-11 rounded-xl"
              placeholder="Ex.: Ler vinte páginas"
              {...register("title")}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="task-description">
              Detalhes <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="task-description"
              className="soft-field mt-2 min-h-24 rounded-xl"
              placeholder="Algum detalhe para lembrar?"
              {...register("description")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="task-category">Categoria</Label>
              <Input
                id="task-category"
                className="soft-field mt-2 h-11 rounded-xl"
                {...register("category")}
              />
              {errors.category && (
                <p className="mt-1 text-xs text-destructive">{errors.category.message}</p>
              )}
            </div>
            <div>
              <Label>Prioridade</Label>
              <Select
                value={watch("priority")}
                onValueChange={(value: Values["priority"]) => setValue("priority", value)}
              >
                <SelectTrigger className="soft-field mt-2 h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="baixa">Baixa</SelectItem>
                  <SelectItem value="media">Média</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="task-date">
              Data <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id="task-date"
              type="date"
              className="soft-field mt-2 h-11 rounded-xl"
              {...register("due_date")}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : task ? "Salvar alterações" : "Criar tarefa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
