import { io } from "socket.io-client";
import { useAuth } from "../store/auth.js";

let socket = null;

/** One shared socket, authenticated with the same JWT as the REST API. */
export function getSocket() {
  const token = useAuth.getState().token;
  // no socket URL (for example a Vercel backend): the screens poll instead
  if (!token || !import.meta.env.VITE_SOCKET_URL) return null;
  if (socket) {
    // a new token: reconnect the same socket, so screens already listening keep working
    if (socket.auth?.token !== token) {
      socket.auth = { token };
      socket.disconnect().connect();
    }
    return socket;
  }
  socket = io(import.meta.env.VITE_SOCKET_URL, { auth: { token }, transports: ["websocket", "polling"] });
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket = null;
}
