import { PDF_COLORS } from "@/service/export/pdftheme.js";

export const drawGridFooter = (doc: PDFKit.PDFDocument): void => {
  const { left, right, bottom } = doc.page.margins;
  const { x, y } = doc;

  // Stops PDFKit adding a blank page when writing inside the bottom margin
  doc.page.margins.bottom = 0;

  doc
    .font("Helvetica")
    .fontSize(7)
    .fillColor(PDF_COLORS.primary)
    .text(
      `Powered by ClassGrid · © ${new Date().getFullYear()} All rights reserved.`,
      left,
      doc.page.height - 18,
      {
        width: doc.page.width - left - right,
        align: "center",
        lineBreak: false,
      },
    );

  doc.page.margins.bottom = bottom;
  doc.x = x;
  doc.y = y;
};
