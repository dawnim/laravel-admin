import mitt from 'mitt'
import type { Options } from '@/config/options'
import { options } from '@/config/options'

type Reverb = NonNullable<Options['reverb']>
const events = [
  'message.created',
  'message.read',
  'notification.created',
  'notification.read',
  'export.updated',
  'user.cache-cleared',
  'realtime.resync'
] as const
type Event = (typeof events)[number]
export const realtime = mitt<Record<Event, Record<string, unknown>>>()

// 每个账号只加入自己的频道。重连后由各模块通过 HTTP 取最新状态。
export function connectRealtime(config: Reverb, id: number, token: string) {
  let closed = false
  let disconnect: () => void
  const sync = () => realtime.emit('realtime.resync', {})
  const visible = () => {
    if (!document.hidden) sync()
  }
  async function start() {
    const [{ default: Echo }, { default: Pusher }] = await Promise.all([
      import('laravel-echo'),
      import('pusher-js')
    ])
    if (closed) return
    const echo = new Echo({
      broadcaster: 'reverb',
      Pusher,
      key: config.key,
      namespace: false,
      wsHost: config.host || location.hostname,
      wsPort: config.port || 80,
      wssPort: config.port || 443,
      forceTLS: (config.scheme || location.protocol.slice(0, -1)) === 'https',
      enabledTransports: ['ws', 'wss'],
      authEndpoint: options.baseURL + '/broadcasting/auth',
      auth: { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } }
    })
    const channel = echo.join('admin.' + id)
    channel.here(sync)
    for (const event of events)
      channel.listen('.' + event, (payload: Record<string, unknown>) => {
        if (!closed) realtime.emit(event, payload)
      })
    document.addEventListener('visibilitychange', visible)
    disconnect = () => echo.disconnect()
  }
  void start()
  return () => {
    closed = true
    disconnect?.()
    document.removeEventListener('visibilitychange', visible)
  }
}
