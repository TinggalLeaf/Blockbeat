/** 数值与时间的展示格式化。 */

export const fmt = (value: number | undefined | null, digits = 1): string =>
  Number(value || 0).toFixed(digits)

export const bytes = (value: number | undefined | null): string =>
  Number(value || 0) >= 1073741824
    ? fmt(Number(value) / 1073741824, 2) + ' GiB'
    : fmt(Number(value) / 1048576, 0) + ' MiB'

export const time = (value: number | undefined | null): string =>
  value ? new Date(value).toLocaleTimeString('zh-CN', { hour12: false }) : '—'

export const count = (value: number | undefined | null): string => Number(value || 0).toLocaleString()
