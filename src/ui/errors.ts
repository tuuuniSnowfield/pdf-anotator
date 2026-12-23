import { Notice } from "obsidian";

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function notifyError(message: string, error: unknown): void {
  new Notice(`${message}: ${errorMessage(error)}`);
}
