import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckSquare2,
  Heart,
  Image,
  Quote,
  Sparkles,
  Target,
} from "lucide-react";
import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import heroImage from "@/assets/cantinho-vintage.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Meu Cantinho — Sua rotina e lembranças em um só lugar" },
      {
        name: "description",
        content:
          "Um espaço pessoal para organizar tarefas, acompanhar metas, escrever seu diário e guardar lembranças.",
      },
      { property: "og:title", content: "Meu Cantinho — Seu espaço. Seu mundo. Seu jeito." },
      {
        property: "og:description",
        content: "Organização pessoal e diário digital com a sua cara.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { data: user } = useUser();
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
        <AppLogo />
        <Button asChild variant={user ? "default" : "outline"} className="rounded-full px-5">
          <Link to={user ? "/inicio" : "/auth"}>
            {user ? "Abrir meu cantinho" : "Entrar"}
            <ArrowRight />
          </Link>
        </Button>
      </header>
      <main>
        <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:pb-28 lg:pt-20">
          <div className="absolute right-0 top-0 -z-0 h-full w-[58%] opacity-70 [mask-image:linear-gradient(to_left,black,transparent)]">
            <img
              src={heroImage}
              alt="Mesa aconchegante com diário, café, flores e fotografias"
              width={1920}
              height={1280}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="relative z-10 max-w-2xl animate-fade-up">
            <p className="eyebrow flex items-center gap-2">
              <Sparkles className="size-4 text-accent" />
              Seu espaço. Seu mundo. Seu jeito.
            </p>
            <h1 className="mt-6 font-display text-6xl font-medium leading-[0.94] tracking-[-0.035em] sm:text-7xl lg:text-[6.2rem]">
              A sua vida merece um lugar <em className="font-medium text-primary">só seu.</em>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
              Planeje seus dias, guarde suas histórias e cuide dos seus sonhos em um cantinho
              digital tão único quanto você.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Button asChild size="lg" className="h-12 rounded-full px-7">
                <Link to={user ? "/inicio" : "/auth"}>
                  {user ? "Voltar ao meu cantinho" : "Criar meu cantinho"}
                  <ArrowRight />
                </Link>
              </Button>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Heart className="size-4 text-accent" />
                Gratuito para começar
              </span>
            </div>
          </div>
          <div className="relative z-10 mt-16 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4 lg:ml-auto lg:mr-4 lg:mt-[-9rem] lg:max-w-md">
            {[
              { icon: CheckSquare2, label: "Tarefas" },
              { icon: BookOpen, label: "Diário" },
              { icon: Target, label: "Metas" },
              { icon: Image, label: "Lembranças" },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="paper-card flex items-center gap-2.5 p-4 text-sm font-medium backdrop-blur-md"
              >
                <Icon className="size-4 text-primary" />
                {label}
              </div>
            ))}
          </div>
        </section>
        <section className="border-y border-border/70 bg-secondary/30 px-5 py-20 sm:px-8">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <p className="eyebrow">Feito para a sua história</p>
              <h2 className="mt-4 font-display text-5xl font-medium leading-tight">
                Mais que organizar.
                <br />
                <em>Um lugar para se sentir bem.</em>
              </h2>
              <p className="mt-5 max-w-md leading-7 text-muted-foreground">
                Sem cara de escritório, sem excesso de informação. Apenas o que importa para você,
                com delicadeza e privacidade.
              </p>
              <ul className="mt-7 space-y-3 text-sm">
                {[
                  "Seus dados e fotos são privados",
                  "Temas e cores que combinam com você",
                  "Tudo salvo para continuar quando quiser",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="paper-card relative min-h-[25rem] p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">Meu cantinho</p>
                  <h3 className="mt-1 text-3xl font-semibold">Hoje, com calma.</h3>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs">Vintage</span>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card/80 p-5">
                  <CheckSquare2 className="size-5 text-primary" />
                  <p className="mt-3 font-display text-xl font-semibold">Pequenos passos</p>
                  <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2">
                      <span className="size-3 rounded-full border border-primary" />
                      Escrever no diário
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="size-3 rounded-full border border-primary" />
                      Regar as plantas
                    </p>
                    <p className="flex items-center gap-2 line-through opacity-60">
                      <Check className="size-3" />
                      Respirar fundo
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl bg-primary p-5 text-primary-foreground">
                  <Quote className="size-5 opacity-70" />
                  <p className="mt-5 font-display text-2xl italic leading-tight">
                    “Sonhe, planeje, conquiste.”
                  </p>
                  <div className="mt-8 flex items-center gap-2 text-xs opacity-80">
                    <Heart className="size-4 fill-accent text-accent" />
                    Frase do meu cantinho
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card/80 p-5 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-xl font-semibold">Meus sonhos</p>
                    <Target className="size-5 text-primary" />
                  </div>
                  <p className="mt-4 text-sm">Viajar para um lugar novo</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full w-2/3 rounded-full bg-accent" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="px-5 py-20 text-center sm:px-8">
          <p className="eyebrow">Comece hoje</p>
          <h2 className="mx-auto mt-4 max-w-2xl font-display text-5xl font-medium">
            O que você quer guardar no seu cantinho?
          </h2>
          <Button asChild size="lg" className="mt-8 h-12 rounded-full px-7">
            <Link to={user ? "/inicio" : "/auth"}>
              {user ? "Entrar no meu cantinho" : "Começar gratuitamente"}
              <ArrowRight />
            </Link>
          </Button>
        </section>
      </main>
      <footer className="border-t border-border px-5 py-7 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <AppLogo />
          <p className="text-xs text-muted-foreground">Um lugar só seu. Do seu jeito.</p>
        </div>
      </footer>
    </div>
  );
}
