import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { GlobalAuthProvider } from "./contexts/AuthContext.jsx";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { GOOGLE_WEB_CLIENT_ID } from "./constant/platform";
createRoot(document.getElementById("root")).render(
  // <React.StrictMode>
  <GoogleOAuthProvider
    clientId={GOOGLE_WEB_CLIENT_ID}
  >
    <GlobalAuthProvider>
      <App />
    </GlobalAuthProvider>
  </GoogleOAuthProvider>

  // </React.StrictMode>
);
