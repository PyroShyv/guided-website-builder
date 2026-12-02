import { useEffect, useState } from "react";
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
import { ImagePicker } from "@/components/image-picker";
import { favoriteSchema, favoriteTypeLabels, favoriteTypes } from "@/lib/schemas";
import type { Favorite } from "@/lib/data";
import { removeImage, uploadImage } from "@/lib/upload";
import { supabase } from "@/integrations/supabase/client";

type Values = z.infer<typeof favoriteSchema>;
const emptyValues: Values = { title: "", type: "frase", content: "" };

export function FavoriteDialog({
  userId,
  favorite,
  open,
  onOpenChange,
}: {
  userId: string;
  favorite?: Favorite | null | undefined;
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
  } = useForm<Values>({ resolver: zodResolver(favoriteSchema), defaultValues: emptyValues });
  useEffect(() => {
    if (!open) return;
    reset(
      favorite
        ? {
            title: favorite.title,
            type: favorite.type as Values["type"],
            content: favorite.content,
          }
        : emptyValues,
    );
    setFile(null);
    setClearImage(false);
  }, [open, reset, favorite]);
  const type = watch("type");

  async function onSubmit(values: Values) {
    let newPath: string | null = null;
    try {
      if (values.type === "imagem" && file) newPath = await uploadImage(userId, file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a imagem.");
      return;
    }
    const oldPath = favorite?.image_path ?? null;
    const imagePath = values.type === "imagem" ? (newPath ?? (clearImage ? null : oldPath)) : null;
    const payload = { ...values, image_path: imagePath };
    const { error } = favorite
      ? await supabase.from("favorites").update(payload).eq("id", favorite.id).eq("user_id", userId)
      : await supabase.from("favorites").insert({ ...payload, user_id: userId });
    if (error) {
      if (newPath) await removeImage(newPath).catch(() => undefined);
      toast.error("Não foi possível salvar o favorito. Tente novamente.");
      return;
    }
    if (oldPath && oldPath !== imagePath) await removeImage(oldPath).catch(() => undefined);
    await queryClient.invalidateQueries({ queryKey: ["favorites", userId] });
    toast.success(favorite ? "Favorito atualizado." : "Favorito guardado.");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {favorite ? "Editar favorito" : "Novo favorito"}
          </DialogTitle>
          <DialogDescription>Guarde o que inspira você.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <Label>Tipo</Label>
            <Select value={type} onValueChange={(value: Values["type"]) => setValue("type", value)}>
              <SelectTrigger className="soft-field mt-2 h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {favoriteTypes.map((item) => (
                  <SelectItem key={item} value={item}>
                    {favoriteTypeLabels[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="favorite-title">Título</Label>
            <Input
              id="favorite-title"
              className="soft-field mt-2 h-11 rounded-xl"
              placeholder="Ex.: Frase para os dias difíceis"
              {...register("title")}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>
          {type === "imagem" && (
            <ImagePicker
              label="Imagem"
              currentPath={clearImage ? null : (favorite?.image_path ?? null)}
              file={file}
              onFileChange={(selected) => {
                setFile(selected);
                if (selected) setClearImage(false);
              }}
              onClear={favorite?.image_path ? () => setClearImage(true) : undefined}
              aspect="aspect-[16/9]"
            />
          )}
          <div>
            <Label htmlFor="favorite-content">
              {type === "link" ? "Endereço" : "Texto"}{" "}
              {type !== "link" && (
                <span className="font-normal text-muted-foreground">(opcional)</span>
              )}
            </Label>
            <Textarea
              id="favorite-content"
              className="soft-field mt-2 min-h-24 rounded-xl"
              placeholder={type === "link" ? "https://..." : "Escreva aqui..."}
              {...register("content")}
            />
            {errors.content && (
              <p className="mt-1 text-xs text-destructive">{errors.content.message}</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : favorite ? "Salvar alterações" : "Guardar favorito"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
