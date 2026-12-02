import { z } from "zod";

export const taskSchema = z.object({
  title: z.string().trim().min(2, "Dê um nome à tarefa.").max(120),
  description: z.string().max(1000),
  category: z.string().trim().min(2, "Informe uma categoria.").max(40),
  priority: z.enum(["baixa", "media", "alta"]),
  due_date: z.string().optional(),
});

export const goalSchema = z.object({
  title: z.string().trim().min(2, "Dê um nome à sua meta.").max(120),
  description: z.string().max(1000),
  deadline: z.string().optional(),
  progress: z.coerce.number().int().min(0).max(100),
});

export const memorySchema = z.object({
  title: z.string().trim().min(2, "Dê um título à lembrança.").max(120),
  description: z.string().max(1500),
  memory_date: z.string().min(1, "Escolha a data."),
  album_id: z.string().optional(),
});

export const albumSchema = z.object({
  title: z.string().trim().min(2, "Dê um nome ao álbum.").max(100),
  description: z.string().max(500),
});

export const habitSchema = z.object({
  name: z.string().trim().min(2, "Dê um nome ao hábito.").max(80),
  description: z.string().max(500),
});

export const favoriteTypeSchema = z.enum(["frase", "link", "imagem", "ideia", "inspiracao"]);
export const favoriteSchema = z.object({
  title: z.string().trim().min(2, "Dê um título ao favorito.").max(120),
  content: z.string().trim().max(2000),
  type: favoriteTypeSchema,
}).superRefine((values, context) => {
  if (values.type === "link" && !/^https?:\/\/[^\s]+$/i.test(values.content)) {
    context.addIssue({ code: "custom", path: ["content"], message: "Cole um link completo, começando com http:// ou https://." });
  }
  if (values.type !== "imagem" && values.type !== "link" && !values.content) {
    context.addIssue({ code: "custom", path: ["content"], message: "Escreva o conteúdo que quer guardar." });
  }
});

export const PASSWORD_MIN_LENGTH = 8;
export const passwordHint = `${PASSWORD_MIN_LENGTH} caracteres, maiúscula, número e símbolo`;
export const strongPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH, `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`).regex(/[A-Z]/, "Inclua uma letra maiúscula.").regex(/[0-9]/, "Inclua um número.").regex(/[^A-Za-z0-9]/, "Inclua um símbolo.");

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Digite seu nome.").max(60),
});

export const passwordChangeSchema = z.object({ password: strongPasswordSchema, confirmation: z.string() }).refine((values) => values.password === values.confirmation, { message: "As senhas não coincidem.", path: ["confirmation"] });

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use uma cor no formato #RRGGBB.");
export const customizationSchema = z.object({
  theme: z.enum(["vintage", "clean", "dark-academia"]),
  primary_color: hexColor,
  secondary_color: hexColor,
  font_family: z.enum(["cormorant", "georgia", "modern"]),
  spotify_url: z.string().trim().max(300).refine((value) => value === "" || /^https:\/\/open\.spotify\.com\//.test(value), "Cole um link do Spotify (open.spotify.com)."),
});
