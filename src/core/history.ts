import type { InkSidecar } from "./types";

export class SidecarHistory {
  private past: InkSidecar[] = [];
  private future: InkSidecar[] = [];

  constructor(public value: InkSidecar) {}

  commit(next: InkSidecar): boolean {
    if (next === this.value) return false;
    this.past.push(this.value);
    this.future = [];
    this.value = next;
    return true;
  }

  undo(): boolean {
    const previous = this.past.pop();
    if (!previous) return false;
    this.future.push(this.value);
    this.value = previous;
    return true;
  }

  redo(): boolean {
    const next = this.future.pop();
    if (!next) return false;
    this.past.push(this.value);
    this.value = next;
    return true;
  }

  canUndo(): boolean {
    return this.past.length > 0;
  }

  canRedo(): boolean {
    return this.future.length > 0;
  }
}
