import type { ClassStage } from "../interface/class.interface";

export interface CsvSubjectRow { rowNumber: number; name: string; code: string | null; stage: ClassStage; track: string; trackId: string | null; errors: string[] }
export const MAX_CSV_BYTES = 2 * 1024 * 1024;
export const MAX_CSV_ROWS = 1000;

function parseRecords(text: string): string[][] {
  const records: string[][] = []; let row: string[] = []; let field = ""; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field.length === 0) quoted = true;
    else if (char === ",") { row.push(field.trim()); field = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field.trim()); if (row.some((value) => value)) records.push(row);
      row = []; field = "";
    } else field += char;
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted value.");
  row.push(field.trim()); if (row.some((value) => value)) records.push(row);
  return records;
}

export function parseSubjectCsv(text: string, tracks: {id: string; name: string; isActive: boolean}[]): CsvSubjectRow[] {
  const records = parseRecords(text.replace(/^\uFEFF/, ""));
  if (!records.length) throw new Error("The CSV file is empty.");
  const headers = records[0].map((value) => value.toLowerCase());
  for (const required of ["name", "stage"]) if (!headers.includes(required)) throw new Error(`Missing required column: ${required}.`);
  for (const allowed of headers) if (!["name", "code", "stage", "track"].includes(allowed)) throw new Error(`Unexpected column: ${allowed}.`);
  if (new Set(headers).size !== headers.length) throw new Error("CSV headers must not repeat.");
  const index = (key: string) => headers.indexOf(key);
  const seenNames = new Set<string>();
  const seenCodes = new Set<string>();
  return records.slice(1).map((record, offset) => {
    const name = record[index("name")] ?? ""; const code = index("code") < 0 ? "" : record[index("code")];
    const stageValue = (record[index("stage")] ?? "").toUpperCase(); const track = index("track") < 0 ? "" : record[index("track")];
    const errors: string[] = []; const stage: ClassStage = stageValue === "SS" ? "SS" : "JSS";
    if (!name) errors.push("Subject name is required.");
    if (stageValue !== "JSS" && stageValue !== "SS") errors.push("Stage must be JSS or SS.");
    if (stageValue === "JSS" && track) errors.push("JSS subjects cannot have a track.");
    const matches = track ? tracks.filter((item) => item.isActive && item.name.trim().toLocaleLowerCase() === track.toLocaleLowerCase()) : [];
    if (track && stageValue === "SS" && matches.length !== 1) errors.push(matches.length ? "Track name is ambiguous; choose a track." : "Track not found; choose an active school track or General.");
    const key = name.trim().toLocaleLowerCase();
    if (key && seenNames.has(key)) errors.push("Duplicate subject name in this file.");
    if (key) seenNames.add(key);
    const codeKey = code.trim().toLocaleLowerCase();
    if (codeKey && seenCodes.has(codeKey)) errors.push("Duplicate subject code in this file.");
    if (codeKey) seenCodes.add(codeKey);
    if (record.length > headers.length) errors.push("Row has more values than the header.");
    return { rowNumber: offset + 2, name, code: code || null, stage, track, trackId: matches.length === 1 ? matches[0].id : null, errors };
  });
}
