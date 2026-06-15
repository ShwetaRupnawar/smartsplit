import React, { createContext, useState, useEffect, useContext } from "react";
import { useAuth } from "./AuthContext";
import { apiFetch, WS_BASE_URL } from "../utils/api";

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);

  // Fetch initial notifications
  useEffect(() => {
    if (user) {
      fetchNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await apiFetch("/notifications/");
      if (res.ok) {
        const data = await res.json();
        const list = data.results || data;
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.is_read).length);
      }
    } catch (err) {
      console.error("Failed to load notifications", err);
    }
  };

  // WebSocket Connection
  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem("access_token");
    if (!token) return;

    const wsUrl = `${WS_BASE_URL}/notifications/?token=${token}`;
    let socket = new WebSocket(wsUrl);
    let reconnectTimeout = null;

    const connect = () => {
      socket.onopen = () => {
        console.log("WebSocket notifications connected");
      };

      socket.onmessage = (event) => {
        try {
          const newNotif = JSON.parse(event.data);
          setNotifications((prev) => [newNotif, ...prev]);
          setUnreadCount((prev) => prev + 1);
          
          // Trigger visual toast
          setToast(newNotif);
          setTimeout(() => setToast(null), 5000);
        } catch (e) {
          console.error("Failed to parse websocket message", e);
        }
      };

      socket.onclose = () => {
        console.log("WebSocket notifications disconnected, retrying...");
        reconnectTimeout = setTimeout(() => {
          socket = new WebSocket(wsUrl);
          connect();
        }, 5000);
      };

      socket.onerror = (err) => {
        console.error("WebSocket error", err);
        socket.close();
      };
    };

    connect();

    return () => {
      socket.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [user]);

  const markAsRead = async (id) => {
    try {
      const res = await apiFetch(`/notifications/${id}/read/`, {
        method: "PATCH",
      });
      if (res.ok) {
        const updated = await res.json();
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? updated : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error("Failed to mark notification as read", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const res = await apiFetch("/notifications/read-all/", {
        method: "POST",
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  };

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, toast, setToast, markAsRead, markAllAsRead }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
