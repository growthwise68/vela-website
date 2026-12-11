/** Escapes one CSV field per RFC 4180: wrap in quotes if it contains a
 * comma, quote, or newline, doubling any internal quotes. */
function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = Array.isArray(value) ? value.join("; ") : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Serializes an array of flat objects to CSV text, columns taken from the
 * keys of the first row. Every row must share the same shape. */
export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const columns = Object.keys(rows[0]);
  const lines = [columns.join(",")];
  for (const row of rows) {
    lines.push(columns.map((col) => escapeCsvField(row[col])).join(","));
  }
  return lines.join("\r\n");
}
