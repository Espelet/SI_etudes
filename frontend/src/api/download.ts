/** Downloads a generated file without retaining its temporary DOM node or Blob URL. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    // Let the browser consume the URL before revoking it, including after a failed click.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
