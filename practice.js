import { createLobby } from "./lobby.js"

// Loop back through the same JSON protocol as a networked match. Queue the
// responses so a user action never re-enters the DOM renderer synchronously.
export function createPracticeSocket(receive) {
  const lobby = createLobby()
  const peer = {
    readyState: 1,
    bufferedAmount: 0,
    send(raw) {
      queueMicrotask(() => receive(JSON.parse(raw)))
    },
    close() {
      peer.readyState = 3
      lobby.disconnect(peer)
    },
  }
  lobby.connect(peer)
  return {
    get readyState() {
      return peer.readyState
    },
    send(raw) {
      lobby.message(peer, raw)
    },
  }
}
