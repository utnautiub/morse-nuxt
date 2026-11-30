/** Hiện trang lỗi của ứng dụng (app/error.vue). Tách riêng để plugin không tự tham chiếu kiểu của chính nó. */
export function showPageError(statusCode: number, statusMessage: string, message: string): void {
  showError({ statusCode, statusMessage, message })
}
