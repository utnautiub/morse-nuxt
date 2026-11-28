import type { Component } from 'vue'
import {
  Activity, AudioLines, BookOpen, ChartLine, CircleHelp, FileAudio, Gauge, House, Keyboard, Settings, Sparkles, Timer, BrainCircuit, ClipboardCheck, MessageCircle, PencilLine, Trophy, UserRound,
} from '@lucide/vue'

export interface NavItem { to: string; label: string; icon: Component; match?: string[]; /** Hiện thẻ "Beta" cạnh tên mục. */ beta?: boolean }
export interface NavGroup { group: string | null; items: NavItem[] }

/** Điều hướng tập trung vào hành trình tự học của một người dùng. */
export const NAV: NavGroup[] = [
  { group: null, items: [
    { to: '/', label: 'Giới thiệu', icon: House },
    { to: '/code', label: 'Bảng mã Morse', icon: BookOpen },
    { to: '/learn', label: 'Học ký hiệu', icon: AudioLines },
  ] },
  { group: 'Luyện tập cá nhân', items: [
    { to: '/reflex', label: 'Trò chơi phản xạ', icon: Activity },
    { to: '/send', label: 'Luyện phát (phím Space)', icon: Keyboard },
    { to: '/write', label: 'Luyện thu viết chữ', icon: PencilLine, beta: true },
    { to: '/audio', label: 'Chấm tệp âm thanh', icon: FileAudio },
    { to: '/exam', label: 'Thi kiểm tra', icon: ClipboardCheck },
    { to: '/train/speed', label: 'Theo tốc độ', icon: Gauge },
    { to: '/train/farnsworth', label: 'Học theo Farnsworth', icon: Timer },
    { to: '/train/koch', label: 'Học theo Koch', icon: AudioLines },
    { to: '/train/adaptive', label: 'Luyện thông minh', icon: Sparkles },
  ] },
  { group: 'Của tôi', items: [
    { to: '/plans', label: 'Bài luyện của tôi', icon: BookOpen },
    { to: '/coach', label: 'Huấn luyện viên AI', icon: BrainCircuit },
    { to: '/chat', label: 'Chatbot luyện Morse', icon: MessageCircle },
    { to: '/exam/stats', label: 'Thống kê thi', icon: ClipboardCheck },
    { to: '/progress', label: 'Tiến bộ', icon: ChartLine },
    { to: '/leaderboard', label: 'Bảng xếp hạng', icon: Trophy },
    { to: '/account', label: 'Tài khoản', icon: UserRound },
    { to: '/settings', label: 'Cài đặt', icon: Settings },
    { to: '/help', label: 'Trợ giúp', icon: CircleHelp },
  ] },
]

/** Điều hướng nhanh trên điện thoại; mục cuối cùng là nút mở toàn bộ menu. */
export const BOTTOM: NavItem[] = [
  { to: '/code', label: 'Bảng mã', icon: BookOpen, match: ['/code'] },
  { to: '/reflex', label: 'Phản xạ', icon: Activity, match: ['/reflex'] },
  { to: '/learn', label: 'Học', icon: AudioLines, match: ['/learn'] },
  { to: '/train/speed', label: 'Luyện', icon: Gauge, match: ['/train'] },
  { to: '/progress', label: 'Tiến bộ', icon: ChartLine, match: ['/progress'] },
]

/** Các trang luyện được nhớ để có thể tiếp tục từ lần trước. */
export const RESUMABLE = ['/code', '/learn', '/reflex', '/train/speed', '/train/farnsworth', '/train/koch', '/train/adaptive']
export const titleOf = (path: string): string => NAV.flatMap(g => g.items).find(i => i.to === path)?.label ?? 'Luyện Morse'
