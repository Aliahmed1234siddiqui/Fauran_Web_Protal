import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../store/auth.js";

/** Sends visitors who are not signed in to /login, and brings them back afterwards. */
export default function ProtectedRoute({ children }) {
  const token = useAuth((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
