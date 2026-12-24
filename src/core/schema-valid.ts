import type { Bounds, InkPoint } from "./types";

export function record(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}

export function invalid(): never {
  throw new Error("Invalid ink sidecar schema");
}

export function color(value: unknown): string {
  if (typeof value !== "string" || !/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)) invalid();
  return value;
}

export function opacity(value: unknown): number {
  return number(value, 0, 1);
}

export function width(value: unknown): number {
  const parsed = number(value, Number.MIN_VALUE, Number.MAX_VALUE);
  return parsed;
}

export function fontSize(value: unknown): number {
  return number(value, 1, 512);
}

export function number(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) invalid();
  return value;
}

export function bounds(value: unknown): Bounds {
  const values = numbers(value);
  if (values.length !== 4 || values[2] <= values[0] || values[3] <= values[1]) invalid();
  return values as Bounds;
}

export function point(value: unknown): InkPoint {
  const values = numbers(value);
  if (values.length !== 3 || values[2] < 0 || values[2] > 1) invalid();
  return values as InkPoint;
}

export function numbers(value: unknown): number[] {
  if (!Array.isArray(value) || !value.every((part) => typeof part === "number" && Number.isFinite(part))) invalid();
  return value;
}
