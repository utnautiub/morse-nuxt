# Thay đổi v45 — Coach recommendation accuracy

- Sửa lỗi chọn “ký tự cần ôn”: trước đây lấy sáu ký tự đã có dữ liệu thấp nhất nhưng không lọc ngưỡng, dẫn đến cả ký tự 100% cũng xuất hiện; đồng thời bỏ qua các ký tự 0% chỉ có một lượt.
- Định nghĩa ký tự cần ôn là độ chính xác hiển thị dưới 90%, có ít nhất một mẫu. Danh sách được ưu tiên từ tỷ lệ thấp nhất, sau đó đến số mẫu nhiều hơn.
- Hiển thị số lượt cùng phần trăm để dữ liệu ít mẫu không bị hiểu nhầm là kết luận chắc chắn.
- Kế hoạch cục bộ chỉ tập trung vào ký tự yếu và các cặp nhầm có căn cứ; khi không có điểm yếu, chuyển sang bài kiểm tra trộn thay vì tự gán E/T/A/N.
- Bổ sung ràng buộc cho AI demo và AI dùng API key cá nhân: chỉ chọn trọng tâm từ danh sách được phân tích trên thiết bị; kiểm tra lại đầu ra trước khi hiển thị.
- Thêm kiểm thử hồi quy cho trường hợp K/W/Y = 0%, G = 53%, V/H/C = 100%.
