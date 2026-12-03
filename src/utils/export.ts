/** Builds RFC 4180 CSV, neutralising spreadsheet formula injection (cells starting with = + - @). */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string | number>>): string {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

function escapeCell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Triggers a client-side file download; data never leaves the device.
 * The byte-order mark helps spreadsheets detect UTF-8 in CSV; disable it for formats that must start with a keyword (e.g. .ics).
 */
export function downloadFile(filename: string, content: string, mime = 'text/csv;charset=utf-8', { bom = true }: { bom?: boolean } = {}): void {
  const blob = new Blob(bom ? ['\uFEFF', content] : [content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
