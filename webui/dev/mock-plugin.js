import { mockHelp, mockJfrReport, mockSnapshot } from './mock-data.js'

// 仅在 vite dev 下启用的假 API，方便脱离 Minecraft 调试面板。
export function mockApiPlugin() {
  return {
    name: 'blockbeat-mock-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = (request.url || '').split('?')[0]
        const routes = {
          '/api/snapshot': mockSnapshot,
          '/api/export': mockSnapshot,
          '/api/health': () => ({ status: 'ok', enabled: true, time: Date.now() }),
          '/api/help': mockHelp,
          '/api/jfr/report': mockJfrReport,
        }
        if (!routes[path]) return next()
        response.setHeader('Content-Type', 'application/json; charset=utf-8')
        response.end(JSON.stringify(routes[path]()))
      })
    },
  }
}
