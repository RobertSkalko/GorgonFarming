import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App";
import { DraftsProvider } from "./lib/drafts";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <DraftsProvider>
        <App />
      </DraftsProvider>
    </HashRouter>
  </React.StrictMode>
);
