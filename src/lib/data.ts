import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type DiaryEntry = Database["public"]["Tables"]["diary_entries"]["Row"];
export type Goal = Database["public"]["Tables"]["goals"]["Row"];
export type Memory = Database["public"]["Tables"]["memories"]["Row"];
export type Album = Database["public"]["Tables"]["albums"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Customization = Database["public"]["Tables"]["user_customization"]["Row"];
export type WidgetSize = "narrow" | "wide";
export type WidgetConfig = { id: string; visible: boolean; size: WidgetSize };

export const defaultWidgets: WidgetConfig[] = [
  { id: "tasks", visible: true, size: "wide" },
  { id: "goals", visible: true, size: "wide" },
  { id: "memories", visible: true, size: "wide" },
  { id: "music", visible: true, size: "narrow" },
  { id: "quote", visible: true, size: "narrow" },
];

export function parseWidgets(value: Json): WidgetConfig[] {
  if (!value || typeof value !== "object" || Array.isArray(value) || !("widgets" in value) || !Array.isArray(value["widgets"])) return defaultWidgets;
  const saved = value["widgets"].flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item) || typeof item["id"] !== "string") return [];
    const known = defaultWidgets.find((widget) => widget.id === item["id"]);
    if (!known) return [];
    return [{ id: known.id, visible: typeof item["visible"] === "boolean" ? item["visible"] : true, size: item["size"] === "narrow" ? "narrow" as const : "wide" as const }];
  });
  return defaultWidgets.map((fallback) => saved.find((widget) => widget.id === fallback.id) ?? fallback);
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listTasks(userId: string): Promise<Task[]> {
  const { data, error } = await supabase.from("tasks").select("*").eq("user_id", userId).order("completed").order("due_date", { nullsFirst: false }).order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return data;
}

export async function listDiaryEntries(userId: string): Promise<DiaryEntry[]> {
  const { data, error } = await supabase.from("diary_entries").select("*").eq("user_id", userId).order("entry_date", { ascending: false }).order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return data;
}

export async function listGoals(userId: string): Promise<Goal[]> {
  const { data, error } = await supabase.from("goals").select("*").eq("user_id", userId).order("completed").order("deadline", { nullsFirst: false }).order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  return data;
}

export async function listMemories(userId: string): Promise<Memory[]> {
  const { data, error } = await supabase.from("memories").select("*").eq("user_id", userId).order("memory_date", { ascending: false }).order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return data;
}

export async function listAlbums(userId: string): Promise<Album[]> {
  const { data, error } = await supabase.from("albums").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return data;
}

export async function getCustomization(userId: string): Promise<Customization> {
  const { data, error } = await supabase.from("user_customization").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  if (data) return data;
  const { data: created, error: insertError } = await supabase.from("user_customization").insert({ user_id: userId }).select("*").single();
  if (insertError) throw insertError;
  return created;
}
