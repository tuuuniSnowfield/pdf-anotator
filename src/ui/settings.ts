import { App, Plugin, PluginSettingTab, Setting } from "obsidian";
import type { InkSettings } from "../core/settings";
import type { InputMode } from "../core/types";

export interface SettingsHost {
  getSettings(): InkSettings;
  updateSettings(patch: Partial<InkSettings>): void;
}

export class InkSettingsTab extends PluginSettingTab {
  constructor(app: App, plugin: Plugin, private host: SettingsHost) {
    super(app, plugin);
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Ink on PDF" });
    new Setting(containerEl).setName("Input mode")
      .setDesc("Auto allows mouse and gives a seen pen priority over touch; other modes restrict input.")
      .addDropdown((dropdown) => dropdown
        .addOption("auto", "Auto").addOption("pen", "Pen only").addOption("finger", "Finger only")
        .setValue(this.host.getSettings().inputMode)
        .onChange((value) => this.applyPatch({ inputMode: value as InputMode })));
    new Setting(containerEl).setName("Export folder")
      .setDesc("Vault-relative folder for batch exports; empty means beside each PDF.")
      .addText((text) => text.setValue(this.host.getSettings().exportFolder)
        .onChange((value) => this.applyPatch({ exportFolder: value })));
    new Setting(containerEl).setName("Filename pattern")
      .setDesc("Use {name} for the PDF basename without its extension; do not include .pdf.")
      .addText((text) => text.setValue(this.host.getSettings().filenamePattern)
        .onChange((value) => this.applyPatch({ filenamePattern: value })));
    new Setting(containerEl).setName("Auto-burn on file close")
      .setDesc("Export an annotated copy whenever a PDF leaf closes.")
      .addToggle((toggle) => toggle.setValue(this.host.getSettings().autoBurn)
        .onChange((value) => this.applyPatch({ autoBurn: value })));
    new Setting(containerEl).setName("Autosave interval (ms)")
      .setDesc("Debounce between ink edits and sidecar writes (250–60000 ms).")
      .addText((text) => {
        text.inputEl.type = "number";
        text.setValue(String(this.host.getSettings().autosaveInterval)).onChange((value) => {
          const interval = Number(value);
          if (Number.isFinite(interval)) this.applyPatch({ autosaveInterval: interval });
        });
      });
    new Setting(containerEl).setName("Hide ink")
      .setDesc("Hide all ink overlays without deleting sidecar data.")
      .addToggle((toggle) => toggle.setValue(this.host.getSettings().hideInk)
        .onChange((value) => this.applyPatch({ hideInk: value })));
  }

  private applyPatch(patch: Partial<InkSettings>) {
    this.host.updateSettings(patch);
  }
}
