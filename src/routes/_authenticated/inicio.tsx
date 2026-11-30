import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({ meta: [{ title: "Início — Meu Cantinho" }, { name: "description", content: "Sua página inicial pessoal com tarefas, metas, lembranças e música." }, { property: "og:title", content: "Meu Cantinho — Início" }, { property: "og:description", content: "Seu espaço pessoal, do seu jeito." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <div className="animate-fade-up"><p className="eyebrow">Seu espaço</p><h1 className="mt-2 text-5xl font-semibold">Olá! Que bom ter você aqui.</h1><p className="mt-3 text-muted-foreground">Seu cantinho está sendo preparado para receber sua história.</p></div>,
});
