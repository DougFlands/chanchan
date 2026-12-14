import { DurableObject } from "cloudflare:workers"
import { createLobby, validOrigin } from "./lobby.js"

// One named object keeps room codes, queues and reconnect tokens consistent across regions.
export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === "/healthz") return new Response("ok")
    if (url.pathname !== "/ws")
      return new Response("Not found", { status: 404 })
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response("Expected WebSocket", { status: 426 })
    if (!validOrigin(request.headers.get("Origin"), url.host))
      return new Response("Invalid origin", { status: 403 })
    return env.LOBBY.getByName("star-isles").fetch(request)
  },
}

export class StarLobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.game = createLobby(Number(env.GAME_TICK_MS) || 500)
  }
  fetch() {
    if (this.ctx.getWebSockets().length >= 512)
      return new Response("Lobby full", { status: 503 })
    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    this.game.connect(server)
    return new Response(null, { status: 101, webSocket: client })
  }
  webSocketMessage(ws, message) {
    this.game.message(ws, message)
  }
  webSocketClose(ws) {
    this.game.disconnect(ws)
    if (ws.readyState === WebSocket.CLOSING) ws.close(1000, "Closed")
  }
  webSocketError(ws) {
    this.game.disconnect(ws)
  }
}
