import { describe, expect, it } from "vitest";
import { goalSchema, strongPasswordSchema, taskSchema } from "@/lib/schemas";
import { MAX_IMAGE_BYTES, validateImageFile } from "@/lib/upload";
import { defaultWidgets, parseWidgets } from "@/lib/data";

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

  it("exige senhas com 12 caracteres, maiúscula, número e símbolo", () => {
    expect(strongPasswordSchema.safeParse("CantinhoSeguro#2026").success).toBe(true);
    expect(strongPasswordSchema.safeParse("cantinho123").success).toBe(false);
  });

  it("recupera todos os widgets quando a configuração salva é inválida", () => {
    expect(parseWidgets(null)).toEqual(defaultWidgets);
    expect(parseWidgets({ widgets: "errado" })).toEqual(defaultWidgets);
  });
});
