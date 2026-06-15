import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { useTheme } from "../context/ThemeContext";
import { apiFetch } from "../utils/api";
import { 
  LayoutDashboard, 
  Plus, 
  Bell, 
  LogOut, 
  Users, 
  ChevronRight, 
  Check, 
  X,
  CreditCard,
  Sun,
  Moon,
  Edit3
} from "lucide-react";

export default function Sidebar({ onCreateGroupClick }) {
  const { user, logout, updateProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [groups, setGroups] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: "", email: "", avatar: "" });
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const navigate = useNavigate();
  const { groupId } = useParams();

  useEffect(() => {
    fetchGroups();
  }, [onCreateGroupClick]);

  const fetchGroups = async () => {
    try {
      const res = await apiFetch("/groups/");
      if (res.ok) {
        const data = await res.json();
        setGroups(data.results || data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleOpenProfileModal = () => {
    setProfileForm({
      name: user.name,
      email: user.email,
      avatar: user.avatar || ""
    });
    setProfileError("");
    setProfileSuccess("");
    setShowProfileModal(true);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    try {
      await updateProfile(profileForm.name, profileForm.email, profileForm.avatar);
      setProfileSuccess("Profile updated successfully!");
      setTimeout(() => {
        setShowProfileModal(false);
        setProfileSuccess("");
      }, 1500);
    } catch (err) {
      setProfileError(err.message || "Failed to update profile.");
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-brand">
        <CreditCard className="text-accent-secondary" size={28} />
        <span className="text-gradient">SmartSplit</span>
      </div>

      {user && (
        <div 
          onClick={handleOpenProfileModal}
          style={{ 
            display: "flex", 
            alignItems: "center", 
            gap: "12px", 
            marginBottom: "28px", 
            padding: "8px",
            borderRadius: "var(--radius-sm)",
            borderBottom: "1px solid var(--border-color)",
            cursor: "pointer",
            transition: "background 0.2s"
          }}
          className="profile-section"
        >
          <div style={{ position: "relative" }}>
            <div className="avatar-circle">
              {user.avatar ? (
                <img src={user.avatar} alt="avatar" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
            </div>
            <span 
              style={{ 
                position: "absolute", 
                bottom: "0px", 
                right: "0px", 
                width: "11px", 
                height: "11px", 
                borderRadius: "50%", 
                background: "var(--success)", 
                border: "2px solid var(--border-avatar)",
                boxShadow: "0 0 10px var(--success)"
              }}
              title="Real-time WebSocket Connected"
            />
          </div>
          <div style={{ flex: 1 }}>
            <h4 style={{ fontSize: "0.95rem", fontWeight: "600" }}>{user.name}</h4>
            <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{user.email}</p>
          </div>
          <Edit3 size={16} style={{ color: "var(--text-secondary)", opacity: 0.7 }} />
        </div>
      )}

      <div className="sidebar-nav">
        <Link to="/" className={`nav-link ${!groupId ? "active" : ""}`}>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </Link>

        <div style={{ marginTop: "24px", marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.75rem", fontWeight: "700", textTransform: "uppercase", color: "var(--text-muted)", tracking: "0.05em" }}>My Groups</span>
          <button 
            onClick={onCreateGroupClick}
            style={{ background: "none", border: "none", color: "var(--accent-secondary)", cursor: "pointer", display: "flex", padding: "4px" }}
            title="Create New Group"
          >
            <Plus size={16} />
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxHeight: "250px", overflowY: "auto", paddingRight: "4px" }}>
          {groups.map((g) => (
            <Link 
              key={g.id} 
              to={`/group/${g.id}`} 
              className={`nav-link ${groupId === g.id ? "active" : ""}`}
              style={{ padding: "10px 12px", fontSize: "0.9rem" }}
            >
              <Users size={16} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{g.name}</span>
              <ChevronRight size={14} style={{ opacity: 0.5 }} />
            </Link>
          ))}
          {groups.length === 0 && (
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", padding: "8px 12px", fontStyle: "italic" }}>No groups joined yet</p>
          )}
        </div>
      </div>

      <div style={{ position: "relative", marginTop: "auto" }}>
        <button 
          onClick={() => setShowNotifications(!showNotifications)}
          className="nav-link"
          style={{ width: "100%", background: "none", border: "none", cursor: "pointer", textAlign: "left", display: "flex", justifyContent: "space-between" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Bell size={20} />
            <span>Notifications</span>
          </div>
          {unreadCount > 0 && (
            <span style={{ background: "var(--accent-primary)", color: "#fff", fontSize: "0.75rem", fontWeight: "700", padding: "2px 8px", borderRadius: "10px" }}>
              {unreadCount}
            </span>
          )}
        </button>

        {showNotifications && (
          <div 
            className="glass-card" 
            style={{ 
              position: "absolute", 
              bottom: "100%", 
              left: "0", 
              right: "0", 
              marginBottom: "8px", 
              zIndex: 100, 
              maxHeight: "350px", 
              overflowY: "auto",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "8px"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-color)", paddingBottom: "8px" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: "700" }}>Notifications</span>
              {unreadCount > 0 && (
                <button 
                  onClick={markAllAsRead}
                  style={{ background: "none", border: "none", color: "var(--accent-secondary)", fontSize: "0.75rem", fontWeight: "600", cursor: "pointer" }}
                >
                  Mark all read
                </button>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {notifications.map((n) => (
                <div 
                  key={n.id} 
                  style={{ 
                    padding: "8px 10px", 
                    borderRadius: "var(--radius-sm)", 
                    background: n.is_read ? "none" : "rgba(99, 102, 241, 0.08)", 
                    border: "1px solid",
                    borderColor: n.is_read ? "transparent" : "var(--border-color-glow)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "8px"
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <p style={{ fontSize: "0.8rem", lineHeight: "1.3", color: n.is_read ? "var(--text-secondary)" : "var(--text-primary)" }}>{n.message}</p>
                    <span style={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  {!n.is_read && (
                    <button 
                      onClick={() => markAsRead(n.id)}
                      style={{ background: "none", border: "none", color: "var(--success)", cursor: "pointer", padding: "2px" }}
                      title="Mark Read"
                    >
                      <Check size={14} />
                    </button>
                  )}
                </div>
              ))}
              {notifications.length === 0 && (
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", padding: "16px 0", textAlign: "center" }}>No notifications</p>
              )}
            </div>
          </div>
        )}
      </div>

      <button 
        onClick={toggleTheme}
        className="nav-link"
        style={{ marginTop: "8px", width: "100%", background: "none", border: "none", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: "12px" }}
      >
        {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
      </button>

      <button 
        onClick={handleLogout}
        className="nav-link"
        style={{ marginTop: "8px", width: "100%", background: "none", border: "none", cursor: "pointer", textAlign: "left", color: "var(--error)" }}
      >
        <LogOut size={20} />
        <span>Log Out</span>
      </button>

      {/* Profile Edit Modal */}
      {showProfileModal && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.65)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div className="glass-card" style={{ width: "100%", maxWidth: "450px", background: "var(--bg-modal, rgba(22, 26, 50, 0.95))" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.25rem", fontFamily: "var(--font-heading)" }}>Edit Profile</h3>
              <button className="btn btn-secondary" onClick={() => setShowProfileModal(false)} style={{ padding: "4px 8px" }}>Cancel</button>
            </div>
            {profileError && <div style={{ color: "var(--error)", marginBottom: "12px", fontSize: "0.85rem" }}>{profileError}</div>}
            {profileSuccess && <div style={{ color: "var(--success)", marginBottom: "12px", fontSize: "0.85rem" }}>{profileSuccess}</div>}
            
            <form onSubmit={handleUpdateProfile}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL (Optional)</label>
                <input 
                  type="url" 
                  className="form-input" 
                  placeholder="https://example.com/avatar.jpg"
                  value={profileForm.avatar}
                  onChange={(e) => setProfileForm({ ...profileForm, avatar: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }}>Save Profile</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
