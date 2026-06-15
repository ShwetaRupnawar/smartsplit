import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../utils/api";
import { 
  Users, 
  Plus, 
  MessageSquare, 
  CreditCard, 
  Trash2, 
  Calendar, 
  Clock, 
  UserPlus, 
  TrendingUp, 
  CheckCircle,
  FileText,
  DollarSign
} from "lucide-react";

export default function GroupDetail({ triggerGroupRefresh }) {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("expenses"); // expenses | settlements | history

  // Modals & Panel states
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");

  // Form states
  const [expenseForm, setExpenseForm] = useState({ title: "", description: "", amount: "", currency: "INR" });
  const [memberForm, setMemberForm] = useState({ email: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const commentEndRef = useRef(null);

  useEffect(() => {
    fetchGroupDetails();
    fetchExpenses();
    fetchSettlements();
    fetchHistory();
  }, [groupId]);

  useEffect(() => {
    if (selectedExpense) {
      fetchComments(selectedExpense.id);
    }
  }, [selectedExpense]);

  const fetchGroupDetails = async () => {
    try {
      const res = await apiFetch(`/groups/${groupId}/`);
      if (res.ok) {
        const data = await res.json();
        setGroup(data);
        setMembers(data.members || []);
      } else {
        navigate("/");
      }
    } catch (err) {
      console.error(err);
      navigate("/");
    }
  };

  const fetchExpenses = async () => {
    try {
      const res = await apiFetch(`/expenses/group/${groupId}/`);
      if (res.ok) {
        const data = await res.json();
        setExpenses(data.results || data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSettlements = async () => {
    try {
      const res = await apiFetch(`/settlements/group/${groupId}/`);
      if (res.ok) {
        const data = await res.json();
        setSettlements(data.results || data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await apiFetch(`/settlements/history/${groupId}/`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.results || data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiFetch("/expenses/", {
        method: "POST",
        body: JSON.stringify({
          group_id: groupId,
          title: expenseForm.title,
          description: expenseForm.description,
          amount: parseFloat(expenseForm.amount),
          currency: expenseForm.currency,
        }),
      });

      if (res.ok) {
        setExpenseForm({ title: "", description: "", amount: "", currency: "INR" });
        setShowExpenseModal(false);
        fetchExpenses();
      } else {
        const errData = await res.json();
        setError(Object.values(errData).flat().join(" ") || "Failed to add expense.");
      }
    } catch (err) {
      setError("Server error.");
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const res = await apiFetch(`/groups/${groupId}/add-member/`, {
        method: "POST",
        body: JSON.stringify({ email: memberForm.email }),
      });

      if (res.ok) {
        setSuccess("Member added successfully!");
        setMemberForm({ email: "" });
        fetchGroupDetails();
        triggerGroupRefresh(); // Refresh sidebar list
        setTimeout(() => {
          setShowMemberModal(false);
          setSuccess("");
        }, 1500);
      } else {
        const errData = await res.json();
        setError(errData.detail || errData.email || "User not found or already in group.");
      }
    } catch (err) {
      setError("Server error.");
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!confirm("Are you sure you want to delete this expense?")) return;
    try {
      const res = await apiFetch(`/expenses/${expenseId}/`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchExpenses();
        setSelectedExpense(null);
      } else {
        alert("You can only delete expenses logged by yourself.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateSettlements = async () => {
    setError("");
    try {
      const res = await apiFetch(`/settlements/generate/${groupId}/`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        fetchSettlements();
        fetchHistory();
        setActiveTab("settlements");
      } else {
        setError(data.detail || "Unable to generate settlement plan.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAsPaid = async (settlementId) => {
    try {
      const res = await apiFetch(`/settlements/${settlementId}/mark-paid/`, {
        method: "PATCH",
      });
      if (res.ok) {
        fetchSettlements();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Comments functionality
  const fetchComments = async (expenseId) => {
    try {
      const res = await apiFetch(`/comments/list/?expense=${expenseId}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.results || data);
        setTimeout(() => commentEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await apiFetch("/comments/", {
        method: "POST",
        body: JSON.stringify({
          expense_id: selectedExpense.id,
          content: newComment,
        }),
      });
      if (res.ok) {
        setNewComment("");
        fetchComments(selectedExpense.id);
        fetchExpenses(); // Update comments count on feed
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!group) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
        <p style={{ color: "var(--text-secondary)", fontSize: "1.2rem" }}>Loading group workspace...</p>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: "32px" }}>
      {/* Left panel: Tab view */}
      <div>
        <div style={{ marginBottom: "28px" }}>
          <h1 style={{ fontSize: "2rem", fontWeight: "800", marginBottom: "8px" }} className="text-gradient">
            {group.name}
          </h1>
          <p style={{ color: "var(--text-secondary)" }}>{group.description || "No description provided."}</p>
        </div>

        {/* Tab Headers */}
        <div 
          style={{ 
            display: "flex", 
            gap: "8px", 
            borderBottom: "1px solid var(--border-color)", 
            paddingBottom: "1px", 
            marginBottom: "24px" 
          }}
        >
          <button 
            className={`btn ${activeTab === "expenses" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("expenses")}
            style={{ padding: "8px 16px", fontSize: "0.85rem" }}
          >
            Expenses Feed
          </button>
          <button 
            className={`btn ${activeTab === "settlements" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("settlements")}
            style={{ padding: "8px 16px", fontSize: "0.85rem" }}
          >
            Optimized Settlements
          </button>
          <button 
            className={`btn ${activeTab === "history" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setActiveTab("history")}
            style={{ padding: "8px 16px", fontSize: "0.85rem" }}
          >
            Settlement History
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "expenses" && (
          <div className="feed-list">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <h3 style={{ fontSize: "1.25rem", fontFamily: "var(--font-heading)" }}>Transactions Feed</h3>
              <button className="btn btn-accent btn-sm" onClick={() => setShowExpenseModal(true)} style={{ padding: "8px 16px", fontSize: "0.8rem" }}>
                <Plus size={16} /> Log Expense
              </button>
            </div>

            {expenses.map((e) => (
              <div 
                key={e.id} 
                className="feed-item"
                onClick={() => setSelectedExpense(e)}
              >
                <div className="avatar-circle">
                  {e.paid_by.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 style={{ fontSize: "1rem", fontWeight: "700" }}>{e.title}</h4>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                    Paid by <span style={{ color: "var(--accent-secondary)", fontWeight: "600" }}>{e.paid_by.name}</span>
                  </p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: "1.1rem", fontWeight: "800", color: "var(--accent-primary)" }}>
                      ₹{parseFloat(e.amount).toFixed(2)}
                    </span>
                    <p style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginTop: "2px" }}>
                      {new Date(e.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--text-secondary)", fontSize: "0.8rem" }}>
                    <MessageSquare size={16} />
                    <span>{e.comment_count || 0}</span>
                  </div>
                </div>
              </div>
            ))}

            {expenses.length === 0 && (
              <div className="glass-card" style={{ textAlign: "center", padding: "48px" }}>
                <p style={{ color: "var(--text-secondary)" }}>No expenses recorded in this group yet.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "settlements" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h3 style={{ fontSize: "1.25rem", fontFamily: "var(--font-heading)" }}>Settlement Blueprint</h3>
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "2px" }}>Runs the Minimum Cash Flow solver to balance all debts</p>
              </div>
              <button 
                className="btn btn-primary" 
                onClick={handleGenerateSettlements}
                style={{ padding: "10px 20px", fontSize: "0.85rem" }}
              >
                <TrendingUp size={16} /> Compute Settlements
              </button>
            </div>

            {error && (
              <div 
                style={{ 
                  background: "rgba(239, 68, 68, 0.1)", 
                  border: "1px solid var(--error)", 
                  color: "var(--error-text, #fca5a5)", 
                  padding: "12px 16px", 
                  borderRadius: "var(--radius-md)", 
                  fontSize: "0.85rem", 
                  marginBottom: "20px" 
                }}
              >
                {error}
              </div>
            )}

            <div className="feed-list">
              {settlements.map((s) => (
                <div 
                  key={s.id} 
                  className="glass-card" 
                  style={{ 
                    display: "flex", 
                    justifyContent: "space-between", 
                    alignItems: "center", 
                    padding: "18px", 
                    borderColor: s.status === "paid" ? "var(--success-glow)" : "var(--border-color)",
                    background: s.status === "paid" ? "rgba(16, 185, 129, 0.03)" : "var(--bg-card)"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <div className="avatar-circle" style={{ background: "var(--bg-darker)" }}>
                      💸
                    </div>
                    <div>
                      <p style={{ fontSize: "0.95rem", fontWeight: "600" }}>
                        <span style={{ color: "var(--accent-secondary)" }}>{s.from_user.name}</span> owes{" "}
                        <span style={{ color: "var(--accent-primary)" }}>{s.to_user.name}</span>
                      </p>
                      <span 
                        style={{ 
                          display: "inline-flex", 
                          alignItems: "center", 
                          gap: "4px", 
                          fontSize: "0.7rem", 
                          fontWeight: "700", 
                          textTransform: "uppercase", 
                          color: s.status === "paid" ? "var(--success)" : "var(--warning)",
                          marginTop: "6px"
                        }}
                      >
                        {s.status === "paid" ? <CheckCircle size={12} /> : <Clock size={12} />}
                        {s.status}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                    <span style={{ fontSize: "1.2rem", fontWeight: "800", color: "var(--text-primary)" }}>
                      ₹{parseFloat(s.amount).toFixed(2)}
                    </span>
                    {s.status === "pending" && s.from_user.id === user.id && (
                      <button 
                        className="btn btn-accent" 
                        onClick={() => handleMarkAsPaid(s.id)}
                        style={{ padding: "6px 14px", fontSize: "0.75rem" }}
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {settlements.length === 0 && (
                <div className="glass-card" style={{ textAlign: "center", padding: "48px" }}>
                  <p style={{ color: "var(--text-secondary)" }}>No active settlement plan. Click "Compute Settlements" to generate one.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "history" && (
          <div>
            <h3 style={{ fontSize: "1.25rem", fontFamily: "var(--font-heading)", marginBottom: "20px" }}>Audit Snapshot Log</h3>
            <div className="feed-list">
              {history.map((h) => (
                <div key={h.id} className="glass-card" style={{ padding: "18px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-secondary)" }}>
                      <FileText size={18} />
                      <span style={{ fontSize: "0.9rem", fontWeight: "700" }}>Settlement Run Summary</span>
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {new Date(h.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ background: "var(--bg-darker)", padding: "12px", borderRadius: "var(--radius-sm)", fontSize: "0.85rem" }}>
                    <p style={{ color: "var(--text-secondary)", lineHeight: "1.4" }}>
                      Executed by <strong>{h.generated_by.name}</strong>. Computed <strong>{h.num_transactions}</strong> optimized settlement transaction(s) totaling <strong>₹{parseFloat(h.total_expenses).toFixed(2)}</strong>.
                    </p>
                  </div>
                </div>
              ))}

              {history.length === 0 && (
                <div className="glass-card" style={{ textAlign: "center", padding: "48px" }}>
                  <p style={{ color: "var(--text-secondary)" }}>No historical runs found for this group.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right panel: Members & Quick Actions */}
      <div>
        <div className="glass-card" style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "1px solid var(--border-color)", paddingBottom: "12px" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: "700", display: "flex", alignItems: "center", gap: "8px" }}>
              <Users size={18} /> Members ({members.length})
            </h3>
            <button 
              onClick={() => setShowMemberModal(true)}
              style={{ background: "none", border: "none", color: "var(--accent-secondary)", cursor: "pointer", display: "flex", padding: "4px" }}
              title="Add Member"
            >
              <UserPlus size={18} />
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {members.map((m) => (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div className="avatar-circle" style={{ width: "32px", height: "32px", fontSize: "0.85rem" }}>
                  {m.user.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: "0.85rem", fontWeight: "600" }}>{m.user.name}</h4>
                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "capitalize" }}>{m.role}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showExpenseModal && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div className="glass-card" style={{ width: "100%", maxWidth: "500px", background: "var(--bg-modal, rgba(22, 26, 50, 0.95))" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.25rem", fontFamily: "var(--font-heading)" }}>Log Expense</h3>
              <button className="btn btn-secondary" onClick={() => setShowExpenseModal(false)} style={{ padding: "4px 8px" }}>Close</button>
            </div>
            {error && <div style={{ color: "var(--error)", marginBottom: "12px", fontSize: "0.85rem" }}>{error}</div>}
            <form onSubmit={handleCreateExpense}>
              <div className="form-group">
                <label className="form-label">Expense Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Grocery, Cab, Coffee..." 
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Amount (INR)</label>
                <input 
                  type="number" 
                  step="0.01"
                  className="form-input" 
                  placeholder="0.00" 
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea 
                  className="form-input" 
                  style={{ minHeight: "80px", resize: "vertical" }}
                  placeholder="Describe details..."
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }}>Save Expense</button>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showMemberModal && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
          <div className="glass-card" style={{ width: "100%", maxWidth: "450px", background: "var(--bg-modal, rgba(22, 26, 50, 0.95))" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ fontSize: "1.25rem", fontFamily: "var(--font-heading)" }}>Add Member</h3>
              <button className="btn btn-secondary" onClick={() => setShowMemberModal(false)} style={{ padding: "4px 8px" }}>Close</button>
            </div>
            {error && <div style={{ color: "var(--error)", marginBottom: "12px", fontSize: "0.85rem" }}>{error}</div>}
            {success && <div style={{ color: "var(--success)", marginBottom: "12px", fontSize: "0.85rem" }}>{success}</div>}
            <form onSubmit={handleAddMember}>
              <div className="form-group">
                <label className="form-label">User Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="collaborator@example.com" 
                  value={memberForm.email}
                  onChange={(e) => setMemberForm({ email: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }}>Invite Member</button>
            </form>
          </div>
        </div>
      )}

      {/* Expense Detail & Comments Sidebar/Drawer */}
      {selectedExpense && (
        <div 
          style={{ 
            position: "fixed", 
            top: 0, 
            right: 0, 
            bottom: 0, 
            width: "100%", 
            maxWidth: "460px", 
            background: "var(--bg-drawer, rgba(11, 12, 22, 0.98))", 
            borderLeft: "1px solid var(--border-color)", 
            boxShadow: "var(--shadow-glow)",
            zIndex: 1100, 
            display: "flex", 
            flexDirection: "column",
            animation: "slide-left 0.3s ease-out"
          }}
        >
          <div style={{ padding: "24px", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <span style={{ fontSize: "0.75rem", color: "var(--accent-secondary)", fontWeight: "700" }}>EXPENSE DETAIL</span>
              <h3 style={{ fontSize: "1.25rem", fontWeight: "800", marginTop: "4px" }}>{selectedExpense.title}</h3>
            </div>
            <button className="btn btn-secondary" onClick={() => setSelectedExpense(null)} style={{ padding: "4px 8px" }}>Close</button>
          </div>

          <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px", borderBottom: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Logged by {selectedExpense.paid_by.name}</span>
              <span style={{ fontSize: "1.5rem", fontWeight: "800", color: "var(--accent-primary)" }}>
                ₹{parseFloat(selectedExpense.amount).toFixed(2)}
              </span>
            </div>
            {selectedExpense.description && (
              <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: "1.5", background: "var(--comment-bg, rgba(255,255,255,0.03))", padding: "12px", borderRadius: "var(--radius-sm)" }}>
                {selectedExpense.description}
              </p>
            )}
            
            {/* Delete button only if the logged user matches the creator */}
            {selectedExpense.paid_by.id === user.id && (
              <button 
                onClick={() => handleDeleteExpense(selectedExpense.id)}
                className="btn"
                style={{ color: "var(--error)", background: "rgba(239, 68, 68, 0.08)", borderColor: "rgba(239, 68, 68, 0.2)", border: "1px solid", width: "fit-content", padding: "6px 12px", fontSize: "0.75rem" }}
              >
                <Trash2 size={14} /> Delete Expense
              </button>
            )}
          </div>

          {/* Comments Panel */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "16px 24px", fontSize: "0.85rem", fontWeight: "700", borderBottom: "1px solid var(--border-color)", color: "var(--text-secondary)" }}>
              Discussion Activity
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
              {comments.map((c) => (
                <div key={c.id} style={{ display: "flex", gap: "12px" }}>
                  <div className="avatar-circle" style={{ width: "30px", height: "30px", fontSize: "0.75rem" }}>
                    {c.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="comment-bubble">
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <strong style={{ fontSize: "0.8rem" }}>{c.user.name}</strong>
                      <span style={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>
                        {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: "1.4" }}>{c.content}</p>
                  </div>
                </div>
              ))}
              {comments.length === 0 && (
                <p style={{ fontStyle: "italic", fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "center", padding: "20px 0" }}>
                  No comments yet. Start the conversation!
                </p>
              )}
              <div ref={commentEndRef} />
            </div>

            {/* Comment Input */}
            <form onSubmit={handleAddComment} style={{ padding: "16px 24px", borderTop: "1px solid var(--border-color)", display: "flex", gap: "8px" }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Write a comment..." 
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" style={{ padding: "12px 18px" }}>Post</button>
            </form>
          </div>

          <style>{`
            @keyframes slide-left {
              from { transform: translateX(100%); }
              to { transform: translateX(0); }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
