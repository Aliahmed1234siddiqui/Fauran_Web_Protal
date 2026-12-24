import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../store/auth.js";
import { logout } from "../api/auth.js";
import { closeSocket } from "../lib/socket.js";

/** Returns signOut(): ends the session on the server, then clears everything held locally. */
export default function useLogout() {
  const clear = useAuth((s) => s.clear);
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async function signOut() {
    try {
      await logout();
    } catch {
      /* token may already be invalid; sign out locally anyway */
    }
    closeSocket();
    clear();
    qc.clear();
    navigate("/login");
  };
}
