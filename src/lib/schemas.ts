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

export const strongPasswordSchema = z.string().min(12, "Use pelo menos 12 caracteres.").regex(/[A-Z]/, "Inclua uma letra maiúscula.").regex(/[0-9]/, "Inclua um número.").regex(/[^A-Za-z0-9]/, "Inclua um símbolo.");
