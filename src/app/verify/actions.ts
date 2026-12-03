"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { answerHarnessCode, ConsoleError, signOutHarnessMachine } from "@/lib/juscad-console";

// The code the harness shows (letters and digits, with or without the hyphen); the API compares it without case, spaces or hyphens.
const codeSchema = z.string().trim().min(8).max(20).regex(/^[A-Za-z0-9 -]+$/);

function back(params: Record<string, string>): never {
  redirect(`/verify?${new URLSearchParams(params).toString()}`);
}

/** Approves or denies a JusCAD harness sign-in with the visitor's own juscad.com session. The API decides user or developer. */
export async function answerHarnessSignIn(formData: FormData) {
  await requireUser("/verify");
  const code = codeSchema.safeParse(formData.get("code"));
  const decision = formData.get("decision") === "deny" ? "deny" : "approve";
  if (!code.success) back({ result: "error", reason: "BAD_CODE" });
  try {
    const answer = await answerHarnessCode(code.data, decision);
    back({ result: answer.status, machine: answer.machine_name ?? "" });
  } catch (e) {
    if (!(e instanceof ConsoleError)) throw e; // redirect() above throws by design; let it through
    back({ result: "error", reason: e.code, code: code.data, detail: e.code === "MACHINE_LIMIT" ? e.message : "" });
  }
}

/** Signs one of the visitor's own computers out of the harness (the API only finds sessions of this account). */
export async function signOutHarnessMachineAction(formData: FormData) {
  await requireUser("/verify");
  const id = z.string().uuid().safeParse(formData.get("id"));
  const pending = codeSchema.safeParse(formData.get("code"));
  const keep: Record<string, string> = pending.success ? { code: pending.data } : {};
  if (!id.success) back({ ...keep, result: "error", reason: "BAD_MACHINE" });
  try {
    await signOutHarnessMachine(id.data);
  } catch (e) {
    if (!(e instanceof ConsoleError)) throw e;
    back({ ...keep, result: "error", reason: e.code });
  }
  // back with the pending code kept, so the person can approve the new computer straight away
  back({ ...keep, signedOut: "1" });
}
