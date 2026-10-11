/** Lưu một Blob thành tệp tải xuống. */
export function saveFile(filename: string, blob: Blob): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
