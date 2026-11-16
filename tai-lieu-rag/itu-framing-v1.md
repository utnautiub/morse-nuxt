# Dấu = và dấu + trong bản điện: khung của một bức điện

> Mã tài liệu khi nạp: itu-framing-v1
> Nhóm: message-format
> Nguồn: ITU-R M.1677-1 (10/2009), phần "Start and end of a message" · https://www.itu.int/rec/R-REC-M.1677-1-200910-I/en · tóm tắt

Theo ITU-R M.1677-1, dấu gạch đôi "=" (mã −···−, cùng mã với prosign BT) dùng để ngăn cách các phần của bức điện: phần mào đầu, các chỉ dẫn dịch vụ, địa chỉ, nội dung và chữ ký. Dấu cộng "+" (mã ·−·−·, cùng mã với prosign AR) kết thúc mỗi bức điện. Kết thúc một lượt truyền là dấu "+" rồi chữ K (mời bên kia phát). Trạm phát bức điện cuối cùng báo hết việc bằng SK (···−·−). Vì vậy một bản điện luyện thu có dạng "= nội dung +": dấu "=" mở đầu, các nhóm ở giữa, dấu "+" kết thúc. Các tín hiệu thủ tục khác trong cùng khuyến nghị: tín hiệu bắt đầu (−·−·−) gửi trước mỗi lần truyền; chờ (·−···); đã hiểu (···−·); sai/hủy là tám chấm liên tiếp.
