import { describe, expect, it } from "vitest";
import { bestStreak, currentStreak, dateKey, lastDays } from "@/lib/habits";
import { favoriteSchema, habitSchema } from "@/lib/schemas";

describe("Hábitos", () => {
  it("conta dias seguidos até hoje", () => {
    expect(currentStreak(["2026-12-01", "2026-11-30", "2026-11-29"], "2026-12-01")).toBe(3);
  });

  it("mantém a sequência de ontem enquanto hoje não foi registrado", () => {
    expect(currentStreak(["2026-11-30", "2026-11-29"], "2026-12-01")).toBe(2);
  });

  it("zera a sequência depois de um dia sem registro", () => {
    expect(currentStreak(["2026-11-28"], "2026-12-01")).toBe(0);
    expect(currentStreak([], "2026-12-01")).toBe(0);
  });

  it("atravessa a virada de mês e de ano", () => {
    expect(currentStreak(["2027-01-01", "2026-12-31", "2026-12-30"], "2027-01-01")).toBe(3);
  });

  it("encontra a maior sequência e ignora repetidos", () => {
    const days = [
      "2026-11-01",
      "2026-11-02",
      "2026-11-02",
      "2026-11-03",
      "2026-11-10",
      "2026-11-11",
    ];
    expect(bestStreak(days)).toBe(3);
    expect(bestStreak([])).toBe(0);
  });

  it("monta os últimos dias em ordem crescente", () => {
    expect(lastDays("2026-12-01", 3)).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("exige nome no hábito", () => {
    expect(habitSchema.safeParse({ name: "L", description: "" }).success).toBe(false);
    expect(habitSchema.safeParse({ name: "Leitura", description: "" }).success).toBe(true);
  });
});

describe("Favoritos", () => {
  const base = { title: "Inspiração", content: "" };

  it("aceita apenas os cinco tipos previstos", () => {
    expect(favoriteSchema.safeParse({ ...base, type: "frase" }).success).toBe(true);
    expect(favoriteSchema.safeParse({ ...base, type: "video" }).success).toBe(false);
  });

  it("só aceita links http ou https", () => {
    const link = (content: string) => favoriteSchema.safeParse({ ...base, type: "link", content });
    expect(link("https://exemplo.com/a").success).toBe(true);
    expect(link("javascript:alert(1)").success).toBe(false);
    expect(link("").success).toBe(false);
  });
});

import { favoritePhrase } from "@/lib/favorites";

describe("Frase favorita", () => {
  it("usa a frase reserva quando não há favoritas", () => {
    expect(favoritePhrase([], "Reserva")).toBe("Reserva");
    expect(favoritePhrase(["  ", ""], "Reserva")).toBe("Reserva");
  });

  it("escolhe uma das frases e repete no mesmo dia", () => {
    const phrases = ["A", "B", "C"];
    const day = new Date(2026, 11, 1, 9);
    const later = new Date(2026, 11, 1, 22);
    expect(phrases).toContain(favoritePhrase(phrases, "Reserva", day));
    expect(favoritePhrase(phrases, "Reserva", day)).toBe(favoritePhrase(phrases, "Reserva", later));
  });

  it("troca de frase no dia seguinte", () => {
    const phrases = ["A", "B", "C"];
    const first = favoritePhrase(phrases, "R", new Date(2026, 11, 1));
    const next = favoritePhrase(phrases, "R", new Date(2026, 11, 2));
    expect(next).not.toBe(first);
  });
});
