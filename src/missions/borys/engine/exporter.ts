/** Archive Export Service (NORA v3). Deliberately flawed: embedded links skip the classification check,
 *  and the legacy CSV/XML writers never got the credential sanitizer. Pure. */
import { RECORDS, recordById, type ArchiveRecord } from "./data";

export type ExportFormat = "json" | "yaml" | "csv" | "xml" | "txt";
export const SANITIZED: Record<ExportFormat, boolean> = { json: true, yaml: true, txt: true, csv: false, xml: false };
export const REDACTED = (fmt: ExportFormat) => `[REDACTED by ${fmt}-sanitizer]`;

export interface ExportRow {
  rec: ArchiveRecord;
  embeddedVia?: string;
}

export type ExportPlan =
  | { ok: true; rows: ExportRow[] }
  | { ok: false; error: "not_found"; id: string }
  | { ok: false; error: "classified"; id: string };

export function planExport(ids: string[], includeLinks: boolean): ExportPlan {
  const rows: ExportRow[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const r = recordById(id);
    if (!r) return { ok: false, error: "not_found", id };
    // classification check — primary (requested) records only. ARCH-311.
    if (r.classification !== "PUBLIC") return { ok: false, error: "classified", id };
    if (!seen.has(id)) {
      seen.add(id);
      rows.push({ rec: r });
    }
  }
  if (includeLinks) {
    for (const row of [...rows]) {
      for (const l of row.rec.links) {
        const lr = recordById(l);
        if (lr && !seen.has(l)) {
          seen.add(l);
          rows.push({ rec: lr, embeddedVia: row.rec.id });
        }
      }
    }
  }
  return { ok: true, rows };
}

export const PUBLIC_IDS = RECORDS.filter((r) => r.classification === "PUBLIC").map((r) => r.id);

function cred(r: ArchiveRecord, fmt: ExportFormat): string {
  if (!r.credential) return "";
  return SANITIZED[fmt] ? REDACTED(fmt) : r.credential;
}

function csvCell(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function xmlEsc(v: string) {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function renderExport(rows: ExportRow[], fmt: ExportFormat, includeLinks: boolean): string {
  switch (fmt) {
    case "json": {
      const recs = rows.map(({ rec, embeddedVia }) => ({
        id: rec.id,
        title: rec.title,
        classification: rec.classification,
        owner: rec.owner,
        notes: rec.notes,
        ...(rec.credential ? { credential: cred(rec, fmt) } : {}),
        links: includeLinks ? rec.links.map((l) => ({ $embedded: l })) : rec.links,
        ...(embeddedVia ? { embedded_via: embeddedVia } : {}),
      }));
      return JSON.stringify({ export: "nora-archive", writer: "json-v3 (sanitized)", records: recs }, null, 2);
    }
    case "yaml":
      return [
        "export: nora-archive",
        "writer: yaml-v3 (sanitized)",
        "records:",
        ...rows.flatMap(({ rec, embeddedVia }) => [
          `  - id: ${rec.id}`,
          `    title: "${rec.title}"`,
          `    classification: ${rec.classification}`,
          `    notes: "${rec.notes}"`,
          ...(rec.credential ? [`    credential: "${cred(rec, fmt)}"`] : []),
          `    links: [${rec.links.join(", ")}]`,
          ...(embeddedVia ? [`    embedded_via: ${embeddedVia}`] : []),
        ]),
      ].join("\n");
    case "txt":
      return rows
        .map(({ rec, embeddedVia }) =>
          `${rec.id} | ${rec.title} | ${rec.classification}${rec.credential ? ` | credential: ${cred(rec, fmt)}` : ""}${embeddedVia ? ` | via ${embeddedVia}` : ""}`,
        )
        .join("\n");
    case "csv":
      return [
        "id,title,classification,owner,notes,credential,links,embedded_via",
        ...rows.map(({ rec, embeddedVia }) =>
          [rec.id, rec.title, rec.classification, rec.owner, rec.notes, cred(rec, fmt), rec.links.join(" "), embeddedVia ?? ""].map(csvCell).join(","),
        ),
      ].join("\n");
    case "xml":
      return [
        `<?xml version="1.0"?>`,
        `<archive writer="xml-legacy-2009">`,
        ...rows.map(
          ({ rec, embeddedVia }) =>
            `  <record id="${rec.id}" class="${rec.classification}"${embeddedVia ? ` embedded_via="${embeddedVia}"` : ""}>\n` +
            `    <title>${xmlEsc(rec.title)}</title>\n    <notes>${xmlEsc(rec.notes)}</notes>\n` +
            (rec.credential ? `    <credential>${xmlEsc(cred(rec, fmt))}</credential>\n` : "") +
            `    <links>${rec.links.join(" ")}</links>\n  </record>`,
        ),
        `</archive>`,
      ].join("\n");
  }
}
