import { Image as ImageIcon } from "lucide-react";
import { useSignedUrl } from "@/hooks/use-signed-url";
import { cn } from "@/lib/utils";

export function SignedImage({
  path,
  alt,
  className,
}: {
  path: string | null;
  alt: string;
  className?: string;
}) {
  const { data: url, isLoading, isError } = useSignedUrl(path);
  if (!path || isError)
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-secondary text-muted-foreground",
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="size-7" />
      </div>
    );
  if (isLoading || !url)
    return (
      <div className={cn("animate-pulse bg-secondary", className)} aria-label="Carregando imagem" />
    );
  return <img src={url} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
}
