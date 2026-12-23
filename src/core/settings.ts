import type { InputMode } from "./types";

export interface ToolbarPosition { x: number; y: number }

export interface InkSettings {
  inputMode: InputMode;
  exportFolder: string;
  filenamePattern: string;
  autoBurn: boolean;
  autosaveInterval: number;
  hideInk: boolean;
  toolbarPosition: ToolbarPosition;
  toolbarCollapsed: boolean;
  exportHashes: Record<string, string>;
}

export const DEFAULT_SETTINGS: InkSettings = {
  inputMode: "auto",
  exportFolder: "annotated",
  filenamePattern: "{name} annotated",
  autoBurn: false,
  autosaveInterval: 1000,
  hideInk: false,
  toolbarPosition: { x: 16, y: 16 },
  toolbarCollapsed: false,
  exportHashes: {}
};

export function normalizeSettings(value: Partial<InkSettings> | null | undefined): InkSettings {
  const input = value ?? {};
  const mode = input.inputMode;
  const position = input.toolbarPosition;
  return {
    inputMode: mode === "pen" || mode === "finger" ? mode : "auto",
    exportFolder: typeof input.exportFolder === "string" && input.exportFolder.trim()
      ? input.exportFolder : DEFAULT_SETTINGS.exportFolder,
    filenamePattern: typeof input.filenamePattern === "string" && input.filenamePattern.trim()
      ? input.filenamePattern : DEFAULT_SETTINGS.filenamePattern,
    autoBurn: input.autoBurn === true,
    autosaveInterval: finiteNumber(input.autosaveInterval, 1000, 250, 60000),
    hideInk: input.hideInk === true,
    toolbarPosition: {
      x: finiteNumber(position?.x, 16, 0, 100000),
      y: finiteNumber(position?.y, 16, 0, 100000)
    },
    toolbarCollapsed: input.toolbarCollapsed === true,
    exportHashes: stringRecord(input.exportHashes)
  };
}

function finiteNumber(value: number | undefined, fallback: number, min: number, max: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value)) : fallback;
}

function stringRecord(value: Record<string, string> | undefined): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] =>
    typeof entry[1] === "string"));
}
