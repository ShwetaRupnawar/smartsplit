import React from "react";
import { useNotifications } from "../context/NotificationContext";
import { Bell, X } from "lucide-react";

export default function Toast() {
  const { toast, setToast } = useNotifications();

  if (!toast) return null;

  return (
    <div 
      style={{ 
        position: "fixed", 
        top: "24px", 
        right: "24px", 
        zIndex: 9999, 
        minWidth: "320px", 
        maxWidth: "400px", 
        animation: "slide-in 0.3s ease-out"
      }}
    >
      <div 
        className="glass-card pulse-glow" 
        style={{ 
          background: "var(--bg-modal, rgba(22, 26, 50, 0.95))",
          borderColor: "var(--accent-primary)",
          padding: "16px",
          display: "flex",
          gap: "12px",
          alignItems: "center"
        }}
      >
        <div 
          style={{ 
            background: "rgba(99, 102, 241, 0.15)", 
            padding: "8px", 
            borderRadius: "50%", 
            color: "var(--accent-primary)",
            display: "flex"
          }}
        >
          <Bell size={20} />
        </div>
        <div style={{ flex: 1 }}>
          <h5 style={{ fontSize: "0.85rem", fontWeight: "700", marginBottom: "4px", color: "var(--accent-secondary)" }}>Real-Time Alert</h5>
          <p style={{ fontSize: "0.8rem", color: "var(--text-primary)", lineHeight: "1.4" }}>{toast.message}</p>
        </div>
        <button 
          onClick={() => setToast(null)}
          style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", display: "flex", alignSelf: "flex-start", padding: "2px" }}
        >
          <X size={16} />
        </button>
      </div>

      <style>{`
        @keyframes slide-in {
          from {
            transform: translateY(-20px) scale(0.9);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
