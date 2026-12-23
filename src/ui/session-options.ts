import type { InputMode, StrokeStyle } from "../core/types";

export interface SessionOptions {
  autosaveInterval?: () => number;
  style?: () => StrokeStyle;
  inputMode?: () => InputMode;
  penSeen?: () => boolean;
  markPenSeen?: () => void;
  hideInk?: () => boolean;
  onChange?: () => void;
  onClose?: () => void | Promise<void>;
}
