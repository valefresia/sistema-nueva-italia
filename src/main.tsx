import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { SalonDataProvider } from "./hooks/SalonDataContext";
import { App } from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <SalonDataProvider>
        <App />
      </SalonDataProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
