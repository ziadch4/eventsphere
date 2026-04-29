import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("ems_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    if (user) {
      localStorage.setItem("ems_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("ems_user");
    }
  }, [user]);

  useEffect(() => {
    const bootstrap = async () => {
      const token = localStorage.getItem("ems_token");
      if (!token) {
        setBootstrapping(false);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");
        setUser(data);
      } catch (_error) {
        localStorage.removeItem("ems_token");
        localStorage.removeItem("ems_user");
        setUser(null);
      } finally {
        setBootstrapping(false);
      }
    };

    bootstrap();
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
    };

    window.addEventListener("ems:session-expired", handleSessionExpired);
    return () => {
      window.removeEventListener("ems:session-expired", handleSessionExpired);
    };
  }, []);

  const login = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", payload);
      localStorage.setItem("ems_token", data.token);
      setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", payload);
      localStorage.setItem("ems_token", data.token);
      setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (_error) {
      // Ignore logout API failures and still clear the local session.
    }
    localStorage.removeItem("ems_token");
    setUser(null);
  };

  const refreshMe = async () => {
    const token = localStorage.getItem("ems_token");
    if (!token) return null;
    const { data } = await api.get("/auth/me");
    setUser(data);
    return data;
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    refreshMe,
    isAuthenticated: Boolean(user),
    bootstrapping,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
