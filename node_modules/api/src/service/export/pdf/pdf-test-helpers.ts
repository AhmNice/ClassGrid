import PDFDocument from "pdfkit";
import { PDFParse } from "pdf-parse";

export const createTestPdf = (): PDFKit.PDFDocument => {
  return new PDFDocument({
    size: "A3",
    layout: "landscape",
    margins: {
      top: 40,
      right: 40,
      bottom: 40,
      left: 40,
    },
    bufferPages: true,
  });
};

export const getPdfBuffer = (doc: PDFKit.PDFDocument): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    doc.end();
  });
};

export const extractPdfText = async (buffer: Buffer): Promise<string> => {
  const parser = new PDFParse({
    data: new Uint8Array(buffer),
  });

  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
};
