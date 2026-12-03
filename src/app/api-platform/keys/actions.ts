"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { ConsoleError, createKey, revokeKey } from "@/lib/juscad-console";

const PATH = "/api-platform/keys";

export type CreateKeyState = {
  error?: string;
  key?: { api_key: string; display_prefix: string; commands: Record<string, string> };
};

const nameSchema = z.string().trim().min(1, "Give the key a name.").max(60, "Use 60 characters or fewer.");

export async function createKeyAction(_prev: CreateKeyState, formData: FormData): Promise<CreateKeyState> {
  await requireUser(PATH);
  const parsed = nameSchema.safeParse(formData.get("name") || "My first key");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid name." };
  try {
    const k = await createKey(parsed.data);
    revalidatePath(PATH);
    return { key: { api_key: k.api_key, display_prefix: k.display_prefix, commands: k.commands } };
  } catch (e) {
    if (e instanceof ConsoleError) return { error: [e.message, e.hint].filter(Boolean).join(" ") };
    return { error: "Something went wrong. Please try again." };
  }
}

export async function revokeKeyAction(formData: FormData): Promise<void> {
  await requireUser(PATH);
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  try {
    await revokeKey(id);
  } catch {
    // The list below re-renders from the API either way; a failed revoke simply still shows the key as active.
  }
  revalidatePath(PATH);
}
