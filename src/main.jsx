
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { GlobalLoaderProvider } from "./components/GlobalLoader";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <GlobalLoaderProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </GlobalLoaderProvider>
  </React.StrictMode>
);
