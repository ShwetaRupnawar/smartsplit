import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { ThemeProvider } from "./context/ThemeContext";
import Sidebar from "./components/Sidebar";
import Toast from "./components/Toast";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import GroupDetail from "./pages/GroupDetail";
import { apiFetch } from "./utils/api";

function PrivateLayout({ children }) {
  const { user, loading } = useAuth();
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [error, setError] = useState("");
  const [refreshCounter, setRefreshCounter] = useState(0);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <p style={{ color: "var(--text-secondary)", fontSize: "1.2rem" }}>Initializing SmartSplit...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiFetch("/groups/create/", {
        method: "POST",
        body: JSON.stringify({ name: groupName, description: groupDesc }),
      });
      if (res.ok) {
        setGroupName("");
        setGroupDesc("");
        setShowCreateGroup(false);
        setRefreshCounter((prev) => prev + 1); // Trigger sidebar/dashboard reload
      } else {
        const errData = await res.json();
        setError(errData.detail || errData.name || "Failed to create group.");
      }
    } catch (err) {
      setError("Server connection failed.");
    }
  };

  return (
    <div className="app-layout">
      <Sidebar 
        onCreateGroupClick={() => setShowCreateGroup(true)} 
        key={refreshCounter}
      />
      <main className="main-content">
        <Toast />
        {React.cloneElement(children, { 
          triggerGroupRefresh: refreshCounter,
          onCreateGroupClick: () => setShowCreateGroup(true)
        })}
      </main>

      {/* Create Group Modal */}
      {showCreateGroup && (
        <div 
          style={{ 
            position: "fixed", 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            background: "rgba(0,0,0,0.65)", 
            zIndex: 2000, 
            display: "flex", 
            alignItems: "center", 
            justifyContent: "center", 
            padding: "20px" 
          }}
        >
          <div className="glass-card" style={{ width: "100%", maxWidth: "500px", background: "var(--bg-modal)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.25rem", fontFamily: "var(--font-heading)" }}>Create Group Workspace</h3>
              <button className="btn btn-secondary" onClick={() => setShowCreateGroup(false)} style={{ padding: "4px 8px" }}>Cancel</button>
            </div>
            {error && <div style={{ color: "var(--error)", marginBottom: "12px", fontSize: "0.85rem" }}>{error}</div>}
            
            <form onSubmit={handleCreateGroup}>
              <div className="form-group">
                <label className="form-label">Group Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Europe Trip 2026, Flatmates" 
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea 
                  className="form-input" 
                  style={{ minHeight: "80px", resize: "vertical" }}
                  placeholder="Describe the context of this group..."
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }}>Create Group</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <Router>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Private Routes */}
              <Route 
                path="/" 
                element={
                  <PrivateLayout>
                    <Dashboard />
                  </PrivateLayout>
                } 
              />
              <Route 
                path="/group/:groupId" 
                element={
                  <PrivateLayout>
                    <GroupDetail />
                  </PrivateLayout>
                } 
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
