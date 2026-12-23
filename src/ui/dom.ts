export function makeButton(label: string, action: () => void, className = ""): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.className = className;
  button.addEventListener("click", action);
  return button;
}

export function makeRow(className = ""): HTMLDivElement {
  const row = document.createElement("div");
  row.className = className;
  return row;
}
