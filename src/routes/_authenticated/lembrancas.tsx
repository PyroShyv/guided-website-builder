import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/lembrancas")({
  head: () => ({ meta: [{ title: "Lembranças — Meu Cantinho" }, { name: "description", content: "Guarde fotos e histórias especiais em álbuns privados." }, { property: "og:title", content: "Lembranças — Meu Cantinho" }, { property: "og:description", content: "Momentos bonitos merecem um lugar especial." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <div><p className="eyebrow">Momentos para guardar</p><h1 className="mt-2 text-5xl font-semibold">Minhas lembranças</h1></div>,
});
