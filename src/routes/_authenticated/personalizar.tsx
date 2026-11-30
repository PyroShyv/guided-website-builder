import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/personalizar")({
  head: () => ({ meta: [{ title: "Personalizar — Meu Cantinho" }, { name: "description", content: "Escolha temas, cores, fontes e a disposição do seu espaço." }, { property: "og:title", content: "Personalizar — Meu Cantinho" }, { property: "og:description", content: "Deixe seu espaço com a sua cara." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <div><p className="eyebrow">Do seu jeito</p><h1 className="mt-2 text-5xl font-semibold">Personalize seu cantinho</h1></div>,
});
