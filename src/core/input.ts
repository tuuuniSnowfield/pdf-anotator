import type { InputMode } from "./types";

export function allowsPointer(mode: InputMode, pointerType: string, penSeen: boolean): boolean {
  if (pointerType === "mouse") return mode === "auto";
  if (pointerType === "pen") return mode !== "finger";
  if (pointerType !== "touch") return false;
  return mode === "finger" || (mode === "auto" && !penSeen);
}

export function nextInputMode(mode: InputMode): InputMode {
  return mode === "auto" ? "pen" : mode === "pen" ? "finger" : "auto";
}
