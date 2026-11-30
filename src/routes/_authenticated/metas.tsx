import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/metas")({
  head: () => ({ meta: [{ title: "Metas e sonhos — Meu Cantinho" }, { name: "description", content: "Acompanhe o progresso dos seus objetivos e sonhos." }, { property: "og:title", content: "Metas e sonhos — Meu Cantinho" }, { property: "og:description", content: "Cada pequeno passo conta." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <div><p className="eyebrow">Sonhe, planeje, conquiste</p><h1 className="mt-2 text-5xl font-semibold">Metas e sonhos</h1></div>,
});
