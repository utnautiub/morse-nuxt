# Cập nhật v38 vào project hiện tại

Nếu project hiện tại đã được deploy hoặc đã chạy `npm audit fix --force`, có thể giữ nguyên dependency và chỉ chép đè:

- `app/pages/admin/rag.vue`
- `docs/RAG-ONBOARDING-v38.md`
- `docs/THAY-DOI-v38.md`

Không chép đè `package.json` hoặc `package-lock.json` khi không thay đổi dependency. Sau đó chạy:

```bash
npm run check:sfc
npm run check:ts
npm run build
```

Commit và push các file mới để Vercel tạo deployment mới.
