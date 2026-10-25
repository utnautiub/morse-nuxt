# Thay đổi Morse Personal v16

## Thanh điều hướng mobile — kéo thả kiểu Liquid Glass

- Bấm nhanh một mục vẫn điều hướng theo hành vi thông thường.
- Chạm giữ vào một mục rồi kéo ngang qua các mục: một bề mặt dạng giọt nước/kính nổi lên và bám theo ngón tay.
- Mục gần vị trí ngón tay nhất được xem trước; thả tay sẽ mở trang tương ứng. Kéo tới “Thêm” sẽ mở ngăn điều hướng đầy đủ.
- Kéo dọc được nhường lại cho hành vi cuộn trang; thao tác điều hướng ngang chỉ kích hoạt sau khi vượt ngưỡng chuyển động.
- Mục đang chọn vẫn phản ánh route hiện tại; mục xem trước chỉ xuất hiện trong lúc kéo.
- Có xử lý `pointercancel`, dọn listener khi unmount, và tắt animation khi hệ thống bật `prefers-reduced-motion`.
- Thanh vẫn chỉ hiển thị trên màn hình mobile và tiếp tục bị ẩn khi bật chế độ chơi phản xạ tập trung.

Đây là tương tác lấy cảm hứng từ chuyển động chất lỏng/kính của iOS, được triển khai bằng CSS và Pointer Events thuần; không phụ thuộc thư viện animation ngoài.
