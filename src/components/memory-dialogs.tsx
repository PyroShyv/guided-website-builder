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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImagePicker } from "@/components/image-picker";
import { albumSchema, memorySchema } from "@/lib/schemas";
import { removeImage, uploadImage } from "@/lib/upload";
import type { Album, Memory } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";

const NO_ALBUM = "none";
function localToday() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

type MemoryValues = z.infer<typeof memorySchema>;

export function MemoryDialog({
  userId,
  memory,
  albums,
  defaultAlbumId,
  open,
  onOpenChange,
}: {
  userId: string;
  memory?: Memory | null | undefined;
  albums: Album[];
  defaultAlbumId?: string | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<MemoryValues>({ resolver: zodResolver(memorySchema) });
  useEffect(() => {
    if (!open) return;
    reset(
      memory
        ? {
            title: memory.title,
            description: memory.description,
            memory_date: memory.memory_date,
            album_id: memory.album_id ?? NO_ALBUM,
          }
        : {
            title: "",
            description: "",
            memory_date: localToday(),
            album_id: defaultAlbumId ?? NO_ALBUM,
          },
    );
    setFile(null);
    setFileError(null);
  }, [open, reset, memory, defaultAlbumId]);

  async function onSubmit(values: MemoryValues) {
    if (!memory && !file) {
      setFileError("Escolha a foto desta lembrança.");
      return;
    }
    let newPath: string | null = null;
    try {
      if (file) newPath = await uploadImage(userId, file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a foto.");
      return;
    }
    const albumId = values.album_id && values.album_id !== NO_ALBUM ? values.album_id : null;
    const base = {
      title: values.title,
      description: values.description,
      memory_date: values.memory_date,
      album_id: albumId,
    };
    const { error } = memory
      ? await supabase
          .from("memories")
          .update({ ...base, ...(newPath ? { image_path: newPath } : {}) })
          .eq("id", memory.id)
          .eq("user_id", userId)
      : await supabase.from("memories").insert({ ...base, image_path: newPath!, user_id: userId });
    if (error) {
      if (newPath) await removeImage(newPath).catch(() => undefined);
      toast.error("Não foi possível salvar a lembrança. Tente novamente.");
      return;
    }
    if (memory && newPath) await removeImage(memory.image_path).catch(() => undefined);
    await queryClient.invalidateQueries({ queryKey: ["memories", userId] });
    toast.success(memory ? "Lembrança atualizada." : "Lembrança guardada com carinho.");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {memory ? "Editar lembrança" : "Nova lembrança"}
          </DialogTitle>
          <DialogDescription>Uma foto, uma data e a história por trás dela.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <ImagePicker
              label="Foto"
              currentPath={memory?.image_path ?? null}
              file={file}
              onFileChange={(selected) => {
                setFile(selected);
                setFileError(null);
              }}
            />
            {fileError && <p className="mt-1 text-xs text-destructive">{fileError}</p>}
          </div>
          <div>
            <Label htmlFor="memory-title">Título</Label>
            <Input
              id="memory-title"
              className="soft-field mt-2 h-11 rounded-xl"
              placeholder="Ex.: Café da manhã na praia"
              {...register("title")}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="memory-description">
              Descrição <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="memory-description"
              className="soft-field mt-2 min-h-20 rounded-xl"
              placeholder="O que tornou esse momento especial?"
              {...register("description")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="memory-date">Data</Label>
              <Input
                id="memory-date"
                type="date"
                className="soft-field mt-2 h-11 rounded-xl"
                {...register("memory_date")}
              />
              {errors.memory_date && (
                <p className="mt-1 text-xs text-destructive">{errors.memory_date.message}</p>
              )}
            </div>
            <div>
              <Label>Álbum</Label>
              <Select
                value={watch("album_id") ?? NO_ALBUM}
                onValueChange={(value) => setValue("album_id", value)}
              >
                <SelectTrigger className="soft-field mt-2 h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_ALBUM}>Sem álbum</SelectItem>
                  {albums.map((album) => (
                    <SelectItem key={album.id} value={album.id}>
                      {album.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : memory ? "Salvar alterações" : "Guardar lembrança"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type AlbumValues = z.infer<typeof albumSchema>;

export function AlbumDialog({
  userId,
  album,
  open,
  onOpenChange,
  onSaved,
}: {
  userId: string;
  album?: Album | null | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: ((albumId: string) => void) | undefined;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AlbumValues>({ resolver: zodResolver(albumSchema) });
  useEffect(() => {
    if (open)
      reset(
        album
          ? { title: album.title, description: album.description }
          : { title: "", description: "" },
      );
  }, [open, reset, album]);

  async function onSubmit(values: AlbumValues) {
    const { data, error } = album
      ? await supabase
          .from("albums")
          .update(values)
          .eq("id", album.id)
          .eq("user_id", userId)
          .select("id")
          .single()
      : await supabase
          .from("albums")
          .insert({ ...values, user_id: userId })
          .select("id")
          .single();
    if (error) {
      toast.error("Não foi possível salvar o álbum. Tente novamente.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["albums", userId] });
    toast.success(album ? "Álbum atualizado." : "Álbum criado.");
    onSaved?.(data.id);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {album ? "Editar álbum" : "Novo álbum"}
          </DialogTitle>
          <DialogDescription>Reúna lembranças que contam a mesma história.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <Label htmlFor="album-title">Nome do álbum</Label>
            <Input
              id="album-title"
              className="soft-field mt-2 h-11 rounded-xl"
              placeholder="Ex.: Viagem a Paris"
              {...register("title")}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="album-description">
              Descrição <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="album-description"
              className="soft-field mt-2 min-h-20 rounded-xl"
              {...register("description")}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : album ? "Salvar" : "Criar álbum"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
