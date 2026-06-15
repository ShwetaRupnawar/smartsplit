import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../utils/api";
import { 
  Users, 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  Plus, 
  ArrowRight,
  TrendingDown
} from "lucide-react";

const getGroupCategory = (name) => {
  const lower = name.toLowerCase();
  if (lower.includes("trip") || lower.includes("camp") || lower.includes("travel") || lower.includes("road")) {
    return { label: "Travel", emoji: "✈️", color: "rgba(6, 182, 212, 0.12)", textColor: "var(--accent-secondary)" };
  }
  if (lower.includes("flat") || lower.includes("room") || lower.includes("house") || lower.includes("rent") || lower.includes("home")) {
    return { label: "Home", emoji: "🏠", color: "rgba(16, 185, 129, 0.12)", textColor: "var(--success)" };
  }
  if (lower.includes("office") || lower.includes("project") || lower.includes("work") || lower.includes("team")) {
    return { label: "Work", emoji: "💼", color: "rgba(139, 92, 246, 0.12)", textColor: "var(--accent-primary)" };
  }
  return { label: "Ledger", emoji: "🎉", color: "rgba(245, 158, 11, 0.12)", textColor: "var(--warning)" };
};

export default function Dashboard({ triggerGroupRefresh, onCreateGroupClick }) {
  const [groups, setGroups] = useState([]);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [stats, setStats] = useState({ totalGroups: 0, totalSpent: 0 });

  useEffect(() => {
    fetchDashboardData();
  }, [triggerGroupRefresh]);

  const fetchDashboardData = async () => {
    try {
      // Fetch Groups
      const groupsRes = await apiFetch("/groups/");
      if (groupsRes.ok) {
        const groupsData = await groupsRes.json();
        const groupsList = groupsData.results || groupsData;
        setGroups(groupsList);
        
        // Calculate basic stats
        setStats((prev) => ({
          ...prev,
          totalGroups: groupsList.length,
        }));

        // Fetch recent expenses across groups
        // For local display, we can fetch all expenses for the user's groups
        let allExpenses = [];
        for (const g of groupsList) {
          const expRes = await apiFetch(`/expenses/group/${g.id}/`);
          if (expRes.ok) {
            const expData = await expRes.json();
            const expList = expData.results || expData;
            // Append group info to each expense
            const listWithGroup = expList.map((e) => ({ ...e, groupName: g.name, groupId: g.id }));
            allExpenses = [...allExpenses, ...listWithGroup];
          }
        }
        
        // Sort expenses by date
        allExpenses.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setRecentExpenses(allExpenses.slice(0, 5));

        const totalSpent = allExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
        setStats((prev) => ({
          ...prev,
          totalSpent: totalSpent.toFixed(2),
        }));
      }
    } catch (err) {
      console.error("Failed to load dashboard data", err);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
        <div>
          <h1 style={{ fontSize: "2.25rem", fontWeight: "800", marginBottom: "4px" }}>
            Financial <span className="text-gradient">Workspace</span>
          </h1>
          <p style={{ color: "var(--text-secondary)" }}>Track contributions and generate optimized deferred settlements</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div 
        style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", 
          gap: "24px", 
          marginBottom: "40px" 
        }}
      >
        <div className="glass-card" style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div style={{ background: "rgba(99, 102, 241, 0.15)", padding: "16px", borderRadius: "var(--radius-md)", color: "var(--accent-primary)" }}>
            <Users size={28} />
          </div>
          <div>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", fontWeight: "600", textTransform: "uppercase" }}>Active Groups</p>
            <h3 style={{ fontSize: "1.75rem", fontWeight: "800", marginTop: "4px" }}>{stats.totalGroups}</h3>
          </div>
        </div>

        <div className="glass-card" style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div style={{ background: "rgba(6, 182, 212, 0.15)", padding: "16px", borderRadius: "var(--radius-md)", color: "var(--accent-secondary)" }}>
            <TrendingUp size={28} />
          </div>
          <div>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", fontWeight: "600", textTransform: "uppercase" }}>Total Aggregated Expenses</p>
            <h3 style={{ fontSize: "1.75rem", fontWeight: "800", marginTop: "4px" }}>₹{stats.totalSpent}</h3>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: "32px" }}>
        {/* Groups Grid */}
        <div>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "20px", fontFamily: "var(--font-heading)" }}>My Groups</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" }}>
            {groups.map((g) => {
              const category = getGroupCategory(g.name);
              return (
                <Link 
                  key={g.id} 
                  to={`/group/${g.id}`} 
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="glass-card" style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", cursor: "pointer" }}>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                        <span style={{ 
                          background: category.color, 
                          color: category.textColor, 
                          padding: "4px 10px", 
                          borderRadius: "12px", 
                          fontSize: "0.75rem", 
                          fontWeight: "700",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px"
                        }}>
                          <span>{category.emoji}</span>
                          <span>{category.label}</span>
                        </span>
                      </div>
                      <h3 style={{ fontSize: "1.2rem", fontWeight: "700", marginBottom: "8px" }}>{g.name}</h3>
                      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", lineClamp: 2, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                        {g.description || "No description provided."}
                      </p>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "24px", paddingTop: "12px", borderTop: "1px solid var(--border-color)", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      <span>{g.member_count} Members</span>
                      <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--accent-secondary)", fontWeight: "600" }}>
                        Open <ArrowRight size={14} />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
            
            {/* Inline Quick Add Card */}
            <div 
              onClick={onCreateGroupClick}
              className="glass-card" 
              style={{ 
                minHeight: "180px",
                display: "flex", 
                flexDirection: "column", 
                justifyContent: "center", 
                alignItems: "center", 
                cursor: "pointer",
                border: "2px dashed rgba(139, 92, 246, 0.25)",
                background: "rgba(139, 92, 246, 0.02)",
                transition: "var(--transition-smooth)"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--accent-primary)";
                e.currentTarget.style.background = "rgba(139, 92, 246, 0.06)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.25)";
                e.currentTarget.style.background = "rgba(139, 92, 246, 0.02)";
              }}
            >
              <div style={{ background: "rgba(139, 92, 246, 0.1)", padding: "12px", borderRadius: "50%", color: "var(--accent-primary)", marginBottom: "12px" }}>
                <Plus size={24} />
              </div>
              <span style={{ fontSize: "0.95rem", fontWeight: "700", color: "var(--text-primary)" }}>New Space</span>
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "4px" }}>Start collaboration</p>
            </div>
            {groups.length === 0 && (
              <div className="glass-card" style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px" }}>
                <p style={{ color: "var(--text-secondary)", marginBottom: "20px" }}>You are not in any financial groups yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Feed */}
        <div>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "20px", fontFamily: "var(--font-heading)" }}>Recent Expense Feed</h2>
          <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {recentExpenses.map((e) => (
              <div 
                key={e.id} 
                style={{ 
                  display: "flex", 
                  justifyContent: "space-between", 
                  alignItems: "center", 
                  paddingBottom: "12px", 
                  borderBottom: "1px solid var(--border-color)" 
                }}
              >
                <div>
                  <h4 style={{ fontSize: "0.9rem", fontWeight: "700" }}>{e.title}</h4>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                    in <span style={{ color: "var(--accent-secondary)", fontWeight: "600" }}>{e.groupName}</span> by {e.paid_by.name}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: "1rem", fontWeight: "800", color: "var(--accent-primary)" }}>
                    ₹{parseFloat(e.amount).toFixed(2)}
                  </span>
                  <p style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    {new Date(e.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </p>
                </div>
              </div>
            ))}
            {recentExpenses.length === 0 && (
              <p style={{ fontStyle: "italic", fontSize: "0.85rem", color: "var(--text-muted)", textAlign: "center", padding: "20px 0" }}>
                No recent expenses logged
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
