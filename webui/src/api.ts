/** 与游戏内 WebServer 对接的类型化客户端。 */

import type { Help, JfrReport, Snapshot } from './types'

const request = async <T>(path: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(path, { cache: 'no-store', ...options })
  const body = (await response.json().catch(() => null)) as { error?: string; message?: string } | null
  if (!response.ok) throw new Error(body?.error || body?.message || `HTTP ${response.status}`)
  return body as T
}

/** 构造 /api/settings 的 POST 地址，键值均做 URL 编码。 */
export const settingUrl = (key: string, value: string | number | boolean): string =>
  `/api/settings?key=${encodeURIComponent(key)}&value=${encodeURIComponent(String(value))}`

export const api = {
  snapshot: () => request<Snapshot>('/api/snapshot'),
  help: () => request<Help>('/api/help'),
  jfrReport: () => request<JfrReport>('/api/jfr/report'),
  post: (path: string) => request<unknown>(path, { method: 'POST' }),
  setting: (key: string, value: string | number | boolean) =>
    request<unknown>(settingUrl(key, value), { method: 'POST' }),
}
