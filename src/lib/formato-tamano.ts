/** Bytes a algo que una persona pueda leer: "2,1 GB", "512 MB". */
export function tamano(bytes: number): string {
  const mb = bytes / 1_048_576;
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${gb.toFixed(1).replace('.', ',')} GB`;
  }
  if (mb >= 1) return `${Math.round(mb)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
