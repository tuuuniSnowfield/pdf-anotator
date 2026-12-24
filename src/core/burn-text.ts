import { PDFString, StandardFonts } from "pdf-lib";
import type { PDFDocument, PDFFont, PDFPage } from "pdf-lib";
import { colorComponents } from "./pdf-color";
import type { InkText } from "./types";

export async function fontForText(document: PDFDocument): Promise<PDFFont> {
  return document.embedFont(StandardFonts.Helvetica);
}

export function burnTexts(document: PDFDocument, page: PDFPage, texts: InkText[], font: PDFFont): void {
  for (const text of texts) addAnnotation(document, page, text, font);
}

function addAnnotation(document: PDFDocument, page: PDFPage, text: InkText, font: PDFFont): void {
  const [x0, y0, , y1] = text.bounds;
  const components = colorComponents(text.color);
  const appearance = document.context.stream(appearanceContent(text, font, components), {
    Type: "XObject", Subtype: "Form", FormType: 1, BBox: text.bounds,
    Matrix: [1, 0, 0, 1, -x0, -y0],
    Resources: { Font: { F1: font.ref } }
  });
  const appearanceRef = document.context.register(appearance);
  const annotation = document.context.obj({
    Type: "Annot",
    Subtype: "FreeText",
    Rect: text.bounds,
    Contents: PDFString.of(text.lines.join("\n")),
    DA: PDFString.of(`/F1 ${text.fontSize} Tf ${components.join(" ")} rg`),
    C: components,
    CA: text.opacity,
    Q: 0,
    F: 4,
    Border: [0, 0, 0],
    Rotate: 0,
    AP: { N: appearanceRef }
  });
  page.node.addAnnot(document.context.register(annotation));
}

function appearanceContent(text: InkText, font: PDFFont,
  components: [number, number, number]): string {
  const [x0, y0, x1, y1] = text.bounds;
  const size = text.fontSize;
  const commands = ["q", `1 0 0 1 0 0 cm`,
    `${x0 + 2} ${y0 + 2} ${Math.max(0, x1 - x0 - 4)} ${Math.max(0, y1 - y0 - 4)} re W n`,
    "BT", `/F1 ${size} Tf`, `${components.join(" ")} rg`,
    `1 0 0 1 ${x0 + 2} ${y1 - size - 2} Tm`];
  text.lines.forEach((line, index) => {
    if (index > 0) commands.push(`0 ${-size * 1.25} Td`);
    const lineWidth = font.widthOfTextAtSize(line, size);
    const available = Math.max(1, x1 - x0 - 4);
    const horizontal = lineWidth > available ? Math.max(1, available / lineWidth * 100) : 100;
    commands.push(`${horizontal} Tz`, `${font.encodeText(line).toString()} Tj`);
  });
  commands.push("ET", "Q");
  return commands.join("\n");
}
