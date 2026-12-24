import { Headset, MessageCircle } from "lucide-react";
import { useOpenChat } from "../../hooks/useChat.js";

/** "Chat with rider" (needs orderId) or "Chat with Fauran Support" (orderId optional). */
export default function ChatButton({ to, orderId, className = "btn-ghost" }) {
  const open = useOpenChat();
  const Icon = to === "rider" ? MessageCircle : Headset;
  return (
    <button type="button" className={className} disabled={open.isPending} onClick={() => open.mutate({ with: to, orderId })}>
      <Icon className="h-4 w-4" aria-hidden /> {to === "rider" ? "Chat with rider" : "Chat with Fauran Support"}
    </button>
  );
}
