import React, { createContext, useState, useEffect } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { api } from "./api/client";

// Create context with default values
export const Context = createContext({
  isAuthenticated: false,
  setIsAuthenticated: () => {},
  user: null,
  setUser: () => {},
  loading: true,
  setLoading: () => {}
});

const AppWrapper = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check authentication on app start
  useEffect(() => {
    const checkAuth = async () => {
      try {
        setLoading(true);
        const response = await api.get("/user/profile/me");
        if (response.data && response.data.success) {
          setIsAuthenticated(true);
          setUser(response.data.user);
        } else {
          setIsAuthenticated(false);
          setUser(null);
        }
      } catch (error) {
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = React.useMemo(() => ({
    isAuthenticated,
    setIsAuthenticated,
    user,
    setUser,
    loading,
    setLoading
  }), [isAuthenticated, user, loading]);

  return (
    <Context.Provider value={contextValue}>
      <App />
    </Context.Provider>
  );
};

// Use createRoot correctly for React 18
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <AppWrapper />
  </React.StrictMode>
);