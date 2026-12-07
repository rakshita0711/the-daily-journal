
import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import App from "./App";
import BlogDetails from "./BlogDetails";
import Admin from "./Admin";
import AdminLogin from "./AdminLogin";
import SavedArticles from "./SavedArticles";
import AllArticles from "./AllArticles";

// Protect Admin Dashboard
function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem("adminToken");

  return token ? children : <Navigate to="/login" replace />;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />

        <Route path="/blog/:id" element={<BlogDetails />} />

        <Route path="/login" element={<AdminLogin />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Admin />
            </ProtectedRoute>
          }
        />
        <Route path="/articles" element={<AllArticles />} />
        <Route path="/bookmarks" element={<SavedArticles />} />
        
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
