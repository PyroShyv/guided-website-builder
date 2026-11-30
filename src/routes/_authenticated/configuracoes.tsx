import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({ meta: [{ title: "Configurações da conta — Meu Cantinho" }, { name: "description", content: "Gerencie seu perfil, senha, privacidade e dados pessoais." }, { property: "og:title", content: "Configurações — Meu Cantinho" }, { property: "og:description", content: "Cuide da sua conta e da sua privacidade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <div><p className="eyebrow">Sua conta</p><h1 className="mt-2 text-5xl font-semibold">Configurações</h1></div>,
});
