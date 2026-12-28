import { readFile } from "node:fs/promises";
import path from "node:path";
import pdfMake from "pdfmake/build/pdfmake";
import type { TDocumentDefinitions } from "pdfmake/interfaces";
import { PRINT_FONT } from "./printResults";

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
const NORMAL_FONT = "NotoSansJP_400Regular.ttf";
const BOLD_FONT = "NotoSansJP_700Bold.ttf";
const fonts = {
  [PRINT_FONT]: { normal: NORMAL_FONT, bold: BOLD_FONT, italics: NORMAL_FONT, bolditalics: BOLD_FONT },
};

async function readFonts() {
  const entries = await Promise.all(
    [NORMAL_FONT, BOLD_FONT].map(async (fileName) => [
      fileName,
      await readFile(path.join(FONT_DIR, fileName), "base64"),
    ]),
  );
  return Object.fromEntries(entries);
}

export async function createPdf(definition: TDocumentDefinitions) {
  const vfs = await readFonts();
  return new Promise<Blob>((resolve, reject) => {
    try {
      pdfMake
        .createPdf(definition, undefined, fonts, vfs)
        .getBuffer((buffer) => resolve(new Blob([new Uint8Array(buffer)], { type: "application/pdf" })));
    } catch (error) {
      reject(error);
    }
  });
}
