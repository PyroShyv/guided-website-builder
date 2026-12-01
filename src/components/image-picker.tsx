import { useEffect, useId, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { SignedImage } from "@/components/signed-image";
import { Button } from "@/components/ui/button";
import { validateImageFile } from "@/lib/upload";
import { cn } from "@/lib/utils";

/**
 * Escolha de imagem com prévia. Mostra a imagem já salva (por caminho privado) até que
 * uma nova seja escolhida; `onClear` permite remover a atual.
 */
export function ImagePicker({
  label,
  currentPath,
  file,
  onFileChange,
  onClear,
  className,
  aspect = "aspect-[4/3]",
}: {
  label: string;
  currentPath: string | null;
  file: File | null;
  onFileChange: (file: File | null) => void;
  onClear?: (() => void) | undefined;
  className?: string;
  aspect?: string;
}) {
  const inputId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(selected: File | undefined) {
    if (!selected) return;
    const problem = validateImageFile(selected);
    setError(problem);
    if (!problem) onFileChange(selected);
  }

  const hasImage = Boolean(preview || currentPath);
  return (
    <div className={className}>
      <p className="text-sm font-medium">{label}</p>
      <div
        className={cn(
          "relative mt-2 overflow-hidden rounded-2xl border border-dashed border-border bg-secondary/40",
          aspect,
        )}
      >
        {preview ? (
          <img
            src={preview}
            alt="Prévia da imagem escolhida"
            className="h-full w-full object-cover"
          />
        ) : currentPath ? (
          <SignedImage path={currentPath} alt="Imagem atual" className="h-full w-full" />
        ) : (
          <label
            htmlFor={inputId}
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 text-sm text-muted-foreground hover:bg-secondary/60"
          >
            <ImagePlus className="size-7 text-primary" />
            Escolher imagem<span className="text-xs">JPG, PNG ou WebP, até 8 MB</span>
          </label>
        )}
        {hasImage && (
          <div className="absolute bottom-2 right-2 flex gap-1.5">
            <Button
              asChild
              type="button"
              size="sm"
              variant="secondary"
              className="rounded-full shadow"
            >
              <label htmlFor={inputId} className="cursor-pointer">
                Trocar
              </label>
            </Button>
            {(file || onClear) && (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="size-8 rounded-full shadow"
                aria-label="Remover imagem"
                onClick={() => {
                  if (file) onFileChange(null);
                  else onClear?.();
                }}
              >
                <X />
              </Button>
            )}
          </div>
        )}
      </div>
      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
    </div>
  );
}
