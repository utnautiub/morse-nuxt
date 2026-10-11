import type { Component } from 'vue'
import {
  AudioLines, Award, ChartLine, CircleHelp, ClipboardCheck, FileCheck, GraduationCap, Gauge, House, PencilLine, Settings, Sparkles, Timer,
} from 'lucide-vue-next'

export interface NavItem { to: string; label: string; icon: Component; match?: string[] }
export interface NavGroup { group: string | null; items: NavItem[] }

/** Menu chính (thanh bên và ngăn kéo trên điện thoại). Thêm trang mới: thêm một dòng ở đây. */
export const NAV: NavGroup[] = [
  { group: null, items: [
    { to: '/', label: 'Giới thiệu', icon: House },
    { to: '/learn', label: 'Học ký hiệu', icon: AudioLines },
  ] },
  { group: 'Luyện thu bản điện', items: [
    { to: '/train/speed', label: 'Theo tốc độ', icon: Gauge },
    { to: '/train/farnsworth', label: 'Farnsworth', icon: Timer },
    { to: '/train/koch', label: 'Koch', icon: GraduationCap },
    { to: '/train/adaptive', label: 'Luyện thông minh', icon: Sparkles },
    { to: '/practice', label: 'Bài tập', icon: PencilLine },
  ] },
  { group: 'Kiểm tra', items: [
    { to: '/exam/self', label: 'Tự kiểm tra', icon: ClipboardCheck },
    { to: '/exam/basic', label: 'Thi cơ bản', icon: FileCheck },
    { to: '/exam/advanced', label: 'Thi nâng cao', icon: Award },
  ] },
  { group: 'Của tôi', items: [
    { to: '/progress', label: 'Tiến bộ', icon: ChartLine },
    { to: '/settings', label: 'Cài đặt', icon: Settings },
    { to: '/help', label: 'Trợ giúp', icon: CircleHelp },
  ] },
]

/** Thanh điều hướng dưới trên điện thoại. `match`: các đường dẫn thuộc mục này. */
export const BOTTOM: NavItem[] = [
  { to: '/learn', label: 'Học', icon: AudioLines, match: ['/learn'] },
  { to: '/train/speed', label: 'Luyện', icon: Gauge, match: ['/train', '/practice'] },
  { to: '/exam/self', label: 'Kiểm tra', icon: ClipboardCheck, match: ['/exam'] },
  { to: '/progress', label: 'Tiến bộ', icon: ChartLine, match: ['/progress'] },
]

/** Các trang "đang học" được nhớ để mở lại (Học tiếp). */
export const RESUMABLE = ['/learn', '/train/speed', '/train/farnsworth', '/train/koch', '/train/adaptive', '/practice']
export const titleOf = (path: string): string => NAV.flatMap(g => g.items).find(i => i.to === path)?.label ?? 'Huấn luyện Morse'
