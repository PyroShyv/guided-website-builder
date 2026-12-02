export type ThemeId = "vintage" | "clean" | "dark-academia";
export type FontId = "cormorant" | "georgia" | "modern";

export const themes: Record<
  ThemeId,
  { label: string; description: string; background: string; primary: string; secondary: string }
> = {
  vintage: {
    label: "Vintage",
    description: "Creme, café e rosa antigo, como um álbum de fotos.",
    background: "#F5EFE6",
    primary: "#806653",
    secondary: "#C99A94",
  },
  clean: {
    label: "Clean",
    description: "Claro e arejado, com poucos detalhes.",
    background: "#FAF8F5",
    primary: "#7A6656",
    secondary: "#D9A9A0",
  },
  "dark-academia": {
    label: "Dark Academia",
    description: "Tons escuros de biblioteca antiga e luz de vela.",
    background: "#2B231D",
    primary: "#C2A06E",
    secondary: "#A0524B",
  },
};

export const fonts: Record<FontId, { label: string; stack: string }> = {
  cormorant: { label: "Cormorant (clássica)", stack: '"Cormorant Garamond", Georgia, serif' },
  georgia: { label: "Georgia (tradicional)", stack: 'Georgia, "Times New Roman", serif' },
  modern: { label: "DM Sans (moderna)", stack: '"DM Sans", ui-sans-serif, system-ui, sans-serif' },
};

export function isThemeId(value: string): value is ThemeId {
  return value in themes;
}
export function isFontId(value: string): value is FontId {
  return value in fonts;
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!match) return 0;
  const [r, g, b] = [match[1]!, match[2]!, match[3]!].map((part) => channel(parseInt(part, 16)));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

/** Texto (creme ou café) com melhor leitura sobre a cor informada. */
export function readableTextOn(hex: string): string {
  const cream = "#FBF7F0";
  const coffee = "#2E231C";
  return contrastRatio(hex, cream) >= contrastRatio(hex, coffee) ? cream : coffee;
}

/** Converte um link comum do Spotify no endereço do player incorporado. */
export function spotifyEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const match =
    /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/.exec(
      url.trim(),
    );
  return match ? `https://open.spotify.com/embed/${match[1]}/${match[2]}` : null;
}

const quotes = [
  "Sonhe, planeje, conquiste.",
  "Pequenos passos também levam longe.",
  "Que seu dia seja leve e cheio de boas coisas.",
  "Cuide de você com o mesmo carinho que oferece aos outros.",
  "Hoje é uma página em branco. Escreva com calma.",
  "O que é bonito para você merece um lugar especial.",
  "Devagar também é um ritmo.",
  "Celebre o que você já construiu.",
];

export function quoteOfTheDay(date = new Date()): string {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  return quotes[day % quotes.length]!;
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  return hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
}
