import { useEffect, useId, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { SignedImage } from "@/components/signed-image";
import { Button } from "@/components/ui/button";
import { validateImageFile } from "@/lib/upload";

export function DiaryPhotos({ paths, files, onFilesChange, onRemovePath, disabled }: { paths: string[]; files: File[]; onFilesChange: (files: File[]) => void; onRemovePath: (path: string) => void; disabled?: boolean | undefined }) {
  const inputId = useId();
  const [previews, setPreviews] = useState<{ url: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const next = files.map((file) => ({ url: URL.createObjectURL(file), name: file.name }));
    setPreviews(next);
    return () => next.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [files]);

  function choose(selected: FileList | null) {
    if (!selected) return;
    const incoming = Array.from(selected);
    const invalid = incoming.map(validateImageFile).find(Boolean);
    if (invalid) { setError(invalid); return; }
    setError(null);
    onFilesChange([...files, ...incoming]);
  }

  return <div className="mt-6 border-t border-border/70 pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-medium">Fotos deste momento</p><p className="mt-0.5 text-xs text-muted-foreground">JPG, PNG ou WebP, até 8 MB cada.</p></div><Button asChild type="button" variant="outline" size="sm" className="rounded-full" disabled={disabled}><label htmlFor={inputId} className="cursor-pointer"><ImagePlus />Adicionar fotos</label></Button></div><input id={inputId} type="file" multiple disabled={disabled} accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { choose(event.target.files); event.target.value = ""; }} />{error && <p className="mt-2 text-xs text-destructive">{error}</p>}{(paths.length > 0 || previews.length > 0) && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{paths.map((path, index) => <div key={path} className="relative overflow-hidden rounded-2xl border border-border"><SignedImage path={path} alt={`Foto ${index + 1} da entrada do diário`} className="aspect-[4/3] w-full" /><Button type="button" size="icon" variant="secondary" className="absolute right-2 top-2 size-8 rounded-full shadow" onClick={() => onRemovePath(path)} aria-label={`Remover foto ${index + 1}`}><X /></Button></div>)}{previews.map((preview, index) => <div key={preview.url} className="relative overflow-hidden rounded-2xl border border-border"><img src={preview.url} alt={`Nova foto: ${preview.name}`} className="aspect-[4/3] w-full object-cover" /><Button type="button" size="icon" variant="secondary" className="absolute right-2 top-2 size-8 rounded-full shadow" onClick={() => onFilesChange(files.filter((_, fileIndex) => fileIndex !== index))} aria-label={`Remover nova foto ${index + 1}`}><X /></Button></div>)}</div>}</div>;
}
