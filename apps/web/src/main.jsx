import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { installDeployRefresh } from "./lib/deployRefresh.js";
import "./styles.css";
import "./underground.css";

installDeployRefresh();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
