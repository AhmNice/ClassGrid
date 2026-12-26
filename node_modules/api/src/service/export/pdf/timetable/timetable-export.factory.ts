import PDFDocument from "pdfkit";
import type {
  ITimetableExportDocument,
  ITimetablePdfLayout,
} from "./timetable-export.types.js";

/**
 * Initializes a buffered PDFKit document configured for ClassGrid timetable export.
 *
 * Creates the document with `autoFirstPage: false` and `bufferPages: true` so
 * callers can add pages dynamically and render headers, footers, or page numbers
 * after layout generation.
 *
 * @param data - Timetable export payload used to populate PDF metadata fields.
 * @param layout - Page size, orientation, and margin configuration.
 * @param name - Optional custom document title; falls back to the timetable's name.
 * @returns A configured `PDFKit.PDFDocument` instance ready for page rendering.
 */
export const createTimetablePdf = (
  data: ITimetableExportDocument,
  layout: ITimetablePdfLayout,
  name?: string,
): PDFKit.PDFDocument => {
  return new PDFDocument({
    size: layout.pageSize,
    layout: layout.orientation.toLowerCase() as "portrait" | "landscape",
    margins: layout.margins,
    autoFirstPage: false,
    bufferPages: true,
    info: {
      Title: name || data.metadata.timetable.name,
      Author: data.metadata.school.name,
      Subject: `${data.metadata.academic.sessionName} - ${data.metadata.academic.termName} Timetable`,
      Creator: "ClassGrid",
      Producer: "ClassGrid",
    },
  });
};
