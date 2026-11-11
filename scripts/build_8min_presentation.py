from pathlib import Path

from pptx import Presentation


ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = Path(r"D:\SQTT\A.I\MorseAI_BaoCao_2026-2027.pptx")
OUTPUT = ROOT / "docs" / "MORSE_PERSONAL_THUYET_TRINH_8_PHUT.pptx"

# Keep the title, problem, feature, AI, privacy, live-demo, roadmap, and closing slides.
KEPT_SLIDE_NUMBERS = [1, 3, 5, 6, 8, 10, 11, 12, 13, 14, 15, 16]


def shape_text(shape: object) -> str:
    if not getattr(shape, "has_text_frame", False):
        return ""
    return shape.text.strip()


def replace_text(slide: object, old: str, new: str) -> None:
    matches = [shape for shape in slide.shapes if shape_text(shape) == old]
    if len(matches) != 1:
        raise ValueError(f"Expected one text box {old!r}; found {len(matches)}")

    text_frame = matches[0].text_frame
    runs = [run for paragraph in text_frame.paragraphs for run in paragraph.runs]
    if runs:
        runs[0].text = new
        for run in runs[1:]:
            run.text = ""
    else:
        text_frame.paragraphs[0].add_run().text = new


def remove_unselected_slides(presentation: Presentation) -> None:
    slide_ids = presentation.slides._sldIdLst
    for index in reversed(range(len(presentation.slides))):
        if index + 1 in KEPT_SLIDE_NUMBERS:
            continue
        slide_id = slide_ids[index]
        presentation.part.drop_rel(slide_id.rId)
        slide_ids.remove(slide_id)


def main() -> None:
    if not TEMPLATE.exists():
        raise FileNotFoundError(f"PowerPoint template not found: {TEMPLATE}")

    presentation = Presentation(str(TEMPLATE))
    if len(presentation.slides) < max(KEPT_SLIDE_NUMBERS):
        raise ValueError("The supplied presentation template has an unexpected slide count")

    replacements = {
        1: {
            "Morse-AI": "Morse Personal",
        },
        5: {
            "Các mô-đun nền tảng tạo ra dữ liệu thực hành để Huấn luyện viên AI có thể hỗ trợ.":
                "Dùng cho tự học và bổ trợ giờ thực hành; các mô-đun ghi nhận kết quả để chọn bước tiếp.",
            "Nhấn ngắn là tích, nhấn dài là tà; có âm báo, dạng sóng thời gian thực và phân tích nhịp phát.":
                "Tự phát bằng Space hoặc chấm tệp âm thanh; xem dạng sóng và phân tích lỗi nhịp.",
        },
        8: {
            "Dữ liệu luyện được phân tích trước trên thiết bị; AI chỉ nhận bản tóm tắt khi người học đồng ý chia sẻ.":
                "Thống kê được phân tích trên thiết bị; bản tóm tắt tiến độ chỉ gửi sau khi người học đồng ý.",
        },
        10: {
            "Offline-first áp dụng cho phần học và luyện cốt lõi; các tác vụ gọi mô hình AI vẫn cần kết nối.":
                "Luyện cốt lõi chạy offline sau khi cache; AI và dịch vụ ngoài cần kết nối.",
        },
        11: {"VIDEO DEMO 01": "LIVE DEMO · 0:50"},
        12: {"VIDEO DEMO 02": "LIVE DEMO · 0:50"},
        13: {"VIDEO DEMO 03": "LIVE DEMO · 1:00"},
        14: {"VIDEO DEMO 04": "LIVE DEMO · 0:45"},
        15: {
            "Trạng thái hiện tại và ưu tiên tiếp theo": "Ngoại lệ demo và hướng cải tiến",
            "Tách rõ những gì đã có trong mã nguồn với những phần còn cần cấu hình, kiểm thử và đánh giá.":
                "Chuẩn bị đường lui cho demo; đánh giá giá trị bằng thử nghiệm thay vì khẳng định.",
            "ĐÃ CÓ TRONG MÃ NGUỒN": "KỊCH BẢN NGOẠI LỆ",
            "Chat AI streaming và kho tri thức lõi; truy xuất ngữ nghĩa tùy cấu hình.":
                "Chưa có lịch sử: chạy bài E/T trước; không suy đoán ký tự yếu.",
            "Huấn luyện viên: phân tích cục bộ, giải thích offline và gợi ý kế hoạch AI.":
                "AI mất mạng/hết quota: chuyển sang bài luyện và kế hoạch offline.",
            "Bài luyện trong chat được chấm bằng bảng mã Morse; kế hoạch được kiểm tra đầu ra.":
                "Tắt consent: không gửi tóm tắt; demo phần luyện cục bộ.",
            "Có luồng quản trị để nạp tài liệu PDF / DOCX / TXT / Markdown khi cấu hình đủ dịch vụ.":
                "Audio lỗi/nhiễu: dùng mẫu ngắn, kiểm tra định dạng hoặc tone.",
            "ƯU TIÊN TIẾP THEO": "CẢI TIẾN TIẾP THEO",
            "Đo chất lượng RAG trên bộ câu hỏi kiểm thử và rà soát thủ công câu trả lời.":
                "Đo RAG trên bộ câu hỏi chuẩn; rà nguồn và độ chính xác.",
            "Tăng cường bảo vệ trang quản trị kho tri thức trước khi mở rộng triển khai.":
                "Kiểm thử trải nghiệm mobile, accessibility và luồng thao tác.",
            "Theo dõi quota/rate limit và kiểm thử phương án dự phòng khi dịch vụ AI lỗi.":
                "Theo dõi quota, lỗi mạng; hoàn thiện cảnh báo và phương án dự phòng.",
            "Chuẩn hóa tài liệu nguồn, cập nhật nội dung và đánh giá trên môi trường thật.":
                "Thử nghiệm với người học, đo trước-sau; chưa tuyên bố hiệu quả.",
            "Chưa đưa ra số liệu hiệu quả định lượng khi chưa có bộ kiểm thử và kết quả thực nghiệm.":
                "Chưa có số liệu thực nghiệm; mọi cải tiến cần đo với người học thật.",
        },
    }

    for original_number, slide_replacements in replacements.items():
        slide = presentation.slides[original_number - 1]
        for old, new in slide_replacements.items():
            replace_text(slide, old, new)

    # Renumber visible footer slide numbers after removing the unused template slides.
    for new_number, original_number in enumerate(KEPT_SLIDE_NUMBERS, start=1):
        if original_number in (1, 16):
            continue
        slide = presentation.slides[original_number - 1]
        old_number = str(original_number)
        candidates = [shape for shape in slide.shapes if shape_text(shape) == old_number]
        if not candidates:
            raise ValueError(f"Could not find footer number {old_number} on template slide {original_number}")
        replace_text(slide, old_number, str(new_number))

    remove_unselected_slides(presentation)
    presentation.core_properties.title = "Morse Personal - Thuyết trình 8 phút"
    presentation.core_properties.subject = "Tính năng, demo, ngoại lệ và lộ trình cải tiến"
    presentation.core_properties.keywords = "Morse Personal, Morse, AI, demo, 8 phút"
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    presentation.save(str(OUTPUT))
    print(f"Created {OUTPUT} ({len(presentation.slides)} slides)")


if __name__ == "__main__":
    main()