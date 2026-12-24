import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import { restoreSession } from "./api/client.js";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } },
});

const toastStyle = { background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)", boxShadow: "var(--shadow-md)", borderRadius: "14px" };

function start() {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
          <Toaster position="top-center" toastOptions={{ duration: 3500, style: toastStyle }} />
        </BrowserRouter>
      </QueryClientProvider>
    </React.StrictMode>
  );
}

if (import.meta.env.DEV) {
  // development only: ?dev=1 previews the logged-in pages with sample data
  import("./dev/seed.js").then(({ seedDev }) => {
    seedDev(queryClient);
    restoreSession().finally(start);
  });
} else {
  restoreSession().finally(start);
}
