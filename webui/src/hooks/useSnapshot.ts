import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { Snapshot } from '../types'

export type ActionFn = (path: string, message?: string) => Promise<void>

const NOTICE_MILLIS = 3500

export function useSnapshot() {
  const [data, setData] = useState<Snapshot | null>(null)
  const [connected, setConnected] = useState(false)
  const [notice, setNotice] = useState('')
  const busy = useRef(false)
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const refresh = useCallback(async () => {
    try {
      setData(await api.snapshot())
      setConnected(true)
    } catch {
      setConnected(false)
    }
  }, [])

  const refreshMillis = data?.settings.refreshMillis || 1000
  useEffect(() => {
    void refresh()
    const timer = setInterval(() => { void refresh() }, refreshMillis)
    return () => clearInterval(timer)
  }, [refresh, refreshMillis])

  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  const notify = useCallback((text: string) => {
    setNotice(text)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(''), NOTICE_MILLIS)
  }, [])

  const action = useCallback<ActionFn>(async (path, message) => {
    if (busy.current) return
    busy.current = true
    try {
      await api.post(path)
      await refresh()
      notify(message || '操作已完成')
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error))
    } finally {
      busy.current = false
    }
  }, [refresh, notify])

  return { data, connected, notice, refresh, action }
}
