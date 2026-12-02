import { supabase } from "@/integrations/supabase/client";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_STORAGE_BYTES = 100 * 1024 * 1024;
const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateImageFile(file: Pick<File, "size" | "type">): string | null {
  if (!acceptedTypes.has(file.type)) return "Use uma imagem JPG, PNG ou WebP.";
  if (file.size > MAX_IMAGE_BYTES) return "A imagem deve ter no máximo 8 MB.";
  return null;
}

export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Não foi possível preparar a imagem.");
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível comprimir a imagem."))),
      "image/webp",
      0.82,
    );
  });
}

/** Soma, em bytes, o tamanho dos arquivos guardados na pasta do usuário. */
export async function getStorageUsage(userId: string): Promise<number> {
  const { data: existing, error } = await supabase.storage
    .from("personal-files")
    .list(userId, { limit: 1000 });
  if (error) throw error;
  return existing.reduce(
    (total, item) =>
      total + (typeof item.metadata?.["size"] === "number" ? item.metadata["size"] : 0),
    0,
  );
}

export async function uploadImage(userId: string, file: File): Promise<string> {
  const validation = validateImageFile(file);
  if (validation) throw new Error(validation);
  const storage = supabase.storage.from("personal-files");
  const used = await getStorageUsage(userId);
  const compressed = await compressImage(file);
  if (compressed.size > MAX_IMAGE_BYTES)
    throw new Error("A imagem comprimida ainda ultrapassa 8 MB.");
  if (used + compressed.size > MAX_STORAGE_BYTES)
    throw new Error(
      "Seu limite de 100 MB foi atingido. Exclua algumas imagens antes de enviar outra.",
    );
  const path = `${userId}/${crypto.randomUUID()}.webp`;
  const { error } = await storage.upload(path, compressed, {
    contentType: "image/webp",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function removeImage(path: string | null): Promise<void> {
  if (!path) return;
  const { error } = await supabase.storage.from("personal-files").remove([path]);
  if (error) throw error;
}
