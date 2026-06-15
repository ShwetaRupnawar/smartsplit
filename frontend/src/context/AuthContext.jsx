import React, { createContext, useState, useEffect, useContext } from "react";
import { apiFetch } from "../utils/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("access_token");
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
      // Optionally sync profile with backend in background
      apiFetch("/auth/profile/")
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error("Stale session");
        })
        .then((profile) => {
          setUser(profile);
          localStorage.setItem("user", JSON.stringify(profile));
        })
        .catch(() => {
          // Silent failure is fine if token is still okay
        });
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await apiFetch("/auth/login/", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || "Failed to log in.");
    }

    localStorage.setItem("access_token", data.access);
    localStorage.setItem("refresh_token", data.refresh);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password) => {
    const res = await apiFetch("/auth/register/", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(Object.values(data).flat().join(" ") || "Registration failed.");
    }

    return data;
  };

  const logout = async () => {
    const refresh = localStorage.getItem("refresh_token");
    if (refresh) {
      try {
        await apiFetch("/auth/logout/", {
          method: "POST",
          body: JSON.stringify({ refresh }),
        });
      } catch (err) {
        console.error("Logout blacklist failed", err);
      }
    }
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const updateProfile = async (name, email, avatar) => {
    const res = await apiFetch("/auth/profile/", {
      method: "PATCH",
      body: JSON.stringify({ name, email, avatar }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(Object.values(data).flat().join(" ") || "Failed to update profile.");
    }

    localStorage.setItem("user", JSON.stringify(data));
    setUser(data);
    return data;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
