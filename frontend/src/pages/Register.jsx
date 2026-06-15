import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CreditCard, Mail, Lock, User } from "lucide-react";

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await register(name, email, password);
      setSuccess("Account created successfully! Redirecting to login...");
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      setError(err.message || "Registration failed.");
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="bg-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
      </div>

      <div className="glass-card auth-card">
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div 
            style={{ 
              display: "inline-flex", 
              background: "rgba(99, 102, 241, 0.15)", 
              padding: "16px", 
              borderRadius: "50%", 
              color: "var(--accent-primary)",
              marginBottom: "16px" 
            }}
          >
            <CreditCard size={32} />
          </div>
          <h2 style={{ fontSize: "2rem", marginBottom: "8px" }} className="text-gradient">Create account</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>Join SmartSplit to collaborate on expenses</p>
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

        {success && (
          <div 
            style={{ 
              background: "rgba(16, 185, 129, 0.1)", 
              border: "1px solid var(--success)", 
              color: "var(--success-text, #a7f3d0)", 
              padding: "12px 16px", 
              borderRadius: "var(--radius-md)", 
              fontSize: "0.85rem", 
              marginBottom: "20px" 
            }}
          >
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div style={{ position: "relative" }}>
              <User 
                size={18} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input 
                type="text" 
                className="form-input" 
                style={{ paddingLeft: "44px" }}
                placeholder="John Doe" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: "relative" }}>
              <Mail 
                size={18} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input 
                type="email" 
                className="form-input" 
                style={{ paddingLeft: "44px" }}
                placeholder="you@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: "28px" }}>
            <label className="form-label">Password</label>
            <div style={{ position: "relative" }}>
              <Lock 
                size={18} 
                style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} 
              />
              <input 
                type="password" 
                className="form-input" 
                style={{ paddingLeft: "44px" }}
                placeholder="•••••••• (min 8 characters)" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: "100%", padding: "14px" }}
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p style={{ marginTop: "24px", textAlign: "center", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--accent-secondary)", textDecoration: "none", fontWeight: "600" }}>
            Sign In here
          </Link>
        </p>
      </div>
    </div>
  );
}
