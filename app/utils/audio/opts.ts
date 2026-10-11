import type { PlayOpts, Settings, TimingOpts } from '../../types'

/** Cài đặt chung → tham số phát âm thanh. */
export const toPlayOpts = (a: Settings): PlayOpts => ({
  tone: a.tone, vol: a.vol / 100, rise: a.rise, distortion: a.distortion, pitchJitter: a.pitchJitter,
  profile: a.profile, noise: a.noise, noiseVol: a.noiseVol / 100, randomize: a.randomize,
})
/** Cài đặt chung → tham số thời gian (tốc độ, giãn cách, số tắt). `extra` ghi đè từng giá trị. */
export const toTimingOpts = (a: Settings, extra: Partial<TimingOpts> = {}): TimingOpts => ({
  cpm: a.gpm * 5, charSpace: a.charSpace, wordSpace: a.wordSpace, abbrev: a.abbrev, ...extra,
})
