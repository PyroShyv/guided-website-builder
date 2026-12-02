import { describe, expect, it } from "vitest";
import { customizationSchema, favoriteSchema, goalSchema, habitSchema, strongPasswordSchema, taskSchema } from "@/lib/schemas";
import { habitStreak, recentDates } from "@/lib/habits";
import { MAX_IMAGE_BYTES, validateImageFile } from "@/lib/upload";
import { defaultWidgets, moveWidget, parseWidgets, serializeWidgets } from "@/lib/data";
import { contrastRatio, readableTextOn, spotifyEmbedUrl } from "@/lib/theme";
import { matches } from "@/lib/search";

describe("Regras do Meu Cantinho", () => {
  it("aceita somente as três prioridades previstas para tarefas", () => {
    const base = { title: "Ler um livro", description: "", category: "Pessoal", due_date: "" };
    expect(taskSchema.safeParse({ ...base, priority: "alta" }).success).toBe(true);
    expect(taskSchema.safeParse({ ...base, priority: "urgente" }).success).toBe(false);
  });

  it("limita o progresso das metas entre 0 e 100", () => {
    const base = { title: "Viajar", description: "", deadline: "" };
    expect(goalSchema.safeParse({ ...base, progress: 100 }).success).toBe(true);
    expect(goalSchema.safeParse({ ...base, progress: 101 }).success).toBe(false);
    expect(goalSchema.safeParse({ ...base, progress: -1 }).success).toBe(false);
  });

  it("recusa arquivos que não sejam JPG, PNG ou WebP e imagens acima de 8 MB", () => {
    expect(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES })).toBeNull();
    expect(validateImageFile({ type: "image/gif", size: 1000 })).toMatch("JPG, PNG ou WebP");
    expect(validateImageFile({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toMatch("8 MB");
  });

  it("exige senhas com 8 caracteres, maiúscula, número e símbolo", () => {
    expect(strongPasswordSchema.safeParse("Email@202").success).toBe(true);
    expect(strongPasswordSchema.safeParse("CantinhoSeguro#2026").success).toBe(true);
    expect(strongPasswordSchema.safeParse("Em@il12").success).toBe(false);
    expect(strongPasswordSchema.safeParse("cantinho123").success).toBe(false);
    expect(strongPasswordSchema.safeParse("Cantinho1234").success).toBe(false);
  });

  it("recupera todos os widgets quando a configuração salva é inválida", () => {
    expect(parseWidgets(null)).toEqual(defaultWidgets);
    expect(parseWidgets({ widgets: "errado" })).toEqual(defaultWidgets);
  });

  it("mantém a ordem salva dos widgets e completa os que faltam", () => {
    const parsed = parseWidgets({ widgets: [{ id: "quote", visible: false, size: "narrow" }, { id: "tasks", visible: true, size: "wide" }, { id: "quote", visible: true, size: "wide" }, { id: "desconhecido", visible: true }] });
    expect(parsed.map((widget) => widget.id)).toEqual(["quote", "tasks", "goals", "memories", "habits", "favorites", "music"]);
    expect(parsed[0]).toEqual({ id: "quote", visible: false, size: "narrow" });
  });

  it("reordena widgets e salva de forma que a leitura devolve o mesmo layout", () => {
    const moved = moveWidget(defaultWidgets, 0, 2);
    expect(moved.map((widget) => widget.id)).toEqual(["goals", "memories", "tasks", "habits", "favorites", "music", "quote"]);
    expect(moveWidget(defaultWidgets, 0, 99)).toBe(defaultWidgets);
    expect(parseWidgets(serializeWidgets(moved))).toEqual(moved);
  });

  it("escolhe texto legível sobre cores personalizadas", () => {
    expect(readableTextOn("#4A382E")).toBe("#FBF7F0");
    expect(readableTextOn("#F5EFE6")).toBe("#2E231C");
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
  });

  it("aceita apenas links do Spotify para o player", () => {
    expect(spotifyEmbedUrl("https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO?si=abc")).toBe("https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO");
    expect(spotifyEmbedUrl("https://open.spotify.com/intl-pt/track/abc123")).toBe("https://open.spotify.com/embed/track/abc123");
    expect(spotifyEmbedUrl("https://exemplo.com/playlist/1")).toBeNull();
    expect(customizationSchema.shape.spotify_url.safeParse("https://exemplo.com").success).toBe(false);
  });

  it("conta a sequência de hábitos até hoje e preserva a sequência quando hoje ainda está pendente", () => {
    expect(habitStreak(["2026-12-02", "2026-12-01", "2026-11-30"], "2026-12-02")).toBe(3);
    expect(habitStreak(["2026-12-01", "2026-11-30"], "2026-12-02")).toBe(2);
    expect(habitStreak(["2026-11-30"], "2026-12-02")).toBe(0);
    expect(recentDates(3, "2026-12-02")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
  });

  it("valida os campos de hábitos e os links guardados em favoritos", () => {
    expect(habitSchema.safeParse({ name: "Leitura", description: "Ler vinte páginas" }).success).toBe(true);
    expect(habitSchema.safeParse({ name: "L", description: "" }).success).toBe(false);
    expect(favoriteSchema.safeParse({ title: "Referência", type: "link", content: "https://exemplo.com/inspiracao" }).success).toBe(true);
    expect(favoriteSchema.safeParse({ title: "Referência", type: "link", content: "exemplo.com" }).success).toBe(false);
    expect(favoriteSchema.safeParse({ title: "Frase vazia", type: "frase", content: "" }).success).toBe(false);
  });

  it("busca sem diferenciar acentos e maiúsculas", () => {
    expect(matches("Minha Lembrança de Paris", "lembranca")).toBe(true);
    expect(matches("Tarefa", "meta")).toBe(false);
  });
});
