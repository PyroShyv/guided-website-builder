import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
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
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { ImagePicker } from "@/components/image-picker";
import { goalSchema } from "@/lib/schemas";
import { removeImage, uploadImage } from "@/lib/upload";
import type { Goal } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";

type Input = z.input<typeof goalSchema>;
type Output = z.output<typeof goalSchema>;
const emptyValues: Input = { title: "", description: "", deadline: "", progress: 0 };

export function GoalDialog({
  userId,
  goal,
  open,
  onOpenChange,
}: {
  userId: string;
  goal?: Goal | null | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [clearImage, setClearImage] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Input, unknown, Output>({
    resolver: zodResolver(goalSchema),
    defaultValues: emptyValues,
  });
  useEffect(() => {
    if (!open) return;
    reset(
      goal
        ? {
            title: goal.title,
            description: goal.description,
            deadline: goal.deadline ?? "",
            progress: goal.progress,
          }
        : emptyValues,
    );
    setFile(null);
    setClearImage(false);
  }, [open, reset, goal]);
  const progress = Number(watch("progress") ?? 0);

  async function onSubmit(values: Output) {
    let newPath: string | null = null;
    try {
      if (file) newPath = await uploadImage(userId, file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a imagem.");
      return;
    }
    const oldPath = goal?.image_path ?? null;
    const imagePath = newPath ?? (clearImage ? null : oldPath);
    const payload = {
      title: values.title,
      description: values.description,
      deadline: values.deadline || null,
      progress: values.progress,
      completed: values.progress === 100,
      image_path: imagePath,
    };
    const { error } = goal
      ? await supabase.from("goals").update(payload).eq("id", goal.id).eq("user_id", userId)
      : await supabase.from("goals").insert({ ...payload, user_id: userId });
    if (error) {
      if (newPath) await removeImage(newPath).catch(() => undefined);
      toast.error("Não foi possível salvar a meta. Tente novamente.");
      return;
    }
    if (oldPath && oldPath !== imagePath) await removeImage(oldPath).catch(() => undefined);
    await queryClient.invalidateQueries({ queryKey: ["goals", userId] });
    toast.success(goal ? "Meta atualizada." : "Meta criada. Um passo de cada vez!");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {goal ? "Editar meta" : "Nova meta"}
          </DialogTitle>
          <DialogDescription>Dê forma ao seu sonho e acompanhe cada avanço.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <Label htmlFor="goal-title">Meta</Label>
            <Input
              id="goal-title"
              className="soft-field mt-2 h-11 rounded-xl"
              placeholder="Ex.: Viajar pelo mundo"
              {...register("title")}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="goal-description">
              Descrição <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="goal-description"
              className="soft-field mt-2 min-h-20 rounded-xl"
              placeholder="Por que essa meta é importante para você?"
              {...register("description")}
            />
          </div>
          <ImagePicker
            label="Imagem de referência (opcional)"
            currentPath={clearImage ? null : (goal?.image_path ?? null)}
            file={file}
            onFileChange={(selected) => {
              setFile(selected);
              if (selected) setClearImage(false);
            }}
            onClear={goal?.image_path ? () => setClearImage(true) : undefined}
            aspect="aspect-[16/9]"
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="goal-deadline">
                Prazo <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="goal-deadline"
                type="date"
                className="soft-field mt-2 h-11 rounded-xl"
                {...register("deadline")}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <Label id="goal-progress-label">Progresso</Label>
                <span className="text-sm font-semibold text-primary">{progress}%</span>
              </div>
              <Slider
                aria-labelledby="goal-progress-label"
                className="mt-5"
                min={0}
                max={100}
                step={5}
                value={[progress]}
                onValueChange={([value]) => setValue("progress", value ?? 0, { shouldDirty: true })}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : goal ? "Salvar alterações" : "Criar meta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
