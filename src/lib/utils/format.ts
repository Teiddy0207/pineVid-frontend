// Shared view-count and relative-time formatting, so every screen that shows
// a video/stream/comment timestamp or count reads the same way (YouTube-style
// "1.2K views" / "3 ngày trước") instead of each component rolling its own.

export function formatViews(count: number | string | undefined | null): string {
  const n = typeof count === 'string' ? parseInt(count, 10) : count
  if (!n || isNaN(n) || n < 0) return '0'
  if (n < 1000) return `${n}`
  if (n < 1_000_000) {
    const v = n / 1000
    return `${v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)}K`
  }
  const v = n / 1_000_000
  return `${v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)}M`
}

// Each entry's amount is both the current unit's "still this unit" threshold
// and the divisor used to step up to the next unit (60s -> 1m, 60m -> 1h, ...).
const RELATIVE_UNITS: [number, string][] = [
  [60, 'giây'],
  [60, 'phút'],
  [24, 'giờ'],
  [7, 'ngày'],
  [4.345, 'tuần'],
  [12, 'tháng'],
  [Number.POSITIVE_INFINITY, 'năm'],
]

export function formatRelativeTime(iso: string | undefined | null): string {
  if (!iso) return 'Gần đây'
  const date = new Date(iso)
  if (isNaN(date.getTime())) return 'Gần đây'

  let diffSeconds = (Date.now() - date.getTime()) / 1000
  if (diffSeconds < 5) return 'Vừa xong'

  for (const [amount, singular] of RELATIVE_UNITS) {
    if (diffSeconds < amount) {
      const value = Math.floor(diffSeconds)
      return `${value} ${singular} trước`
    }
    diffSeconds /= amount
  }
  return date.toLocaleDateString()
}
