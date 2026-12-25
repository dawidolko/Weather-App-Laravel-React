/* The start of the application: the router, who is signed in and the units, around the pages. */
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./Context/AuthContext";
import { UnitsProvider } from "./Context/UnitsContext";
import "./styles/base.css";
import "./styles/weather.css";
import "./styles/pages.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <UnitsProvider>
          <App />
        </UnitsProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
