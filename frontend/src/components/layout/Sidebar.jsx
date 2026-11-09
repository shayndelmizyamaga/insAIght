
import React, { useState } from "react";
import insightLogo from "../../assets/insAIght-logo.png";
import "./Sidebar.css";

const menuItems = [
  { label: "Dashboard", icon: "⌂", page: "dashboard" },
  { label: "Generate Notes", icon: "+", page: "input" },
  { label: "My Notes", icon: "▤", page: "summary" },
  { label: "Quizzes", icon: "✎", page: "quiz-gen" },
  { label: "Retake (Weak Topics)", icon: "◎", page: "results" },
];

function Sidebar({
  page,
  user,
  onLogout,
  onNavigate,
  theme = "light",
  onToggleTheme,
  onEditProfile,
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      className={`ins-sidebar ${
        expanded
          ? "ins-sidebar-expanded"
          : "ins-sidebar-collapsed"
      }`}
    >
      {/* ===== Brand and Toggle ===== */}
      <div className="ins-sidebar-brand">
        <img
          src={insightLogo}
          alt="InsAIght logo"
          className="ins-sidebar-logo"
        />

        {expanded && (
          <span className="ins-sidebar-brand-name">
            insAIght
          </span>
        )}

        <button
          type="button"
          className="ins-sidebar-toggle"
          onClick={() => setExpanded(!expanded)}
          title={expanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
        >
          ☰
        </button>
      </div>

      {/* ===== Navigation ===== */}
      <nav className="ins-sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.label}
            type="button"
            className={`ins-sidebar-link ${
              page === item.page ? "active" : ""
            }`}
            onClick={() => onNavigate(item.page)}
            title={item.label}
          >
            <span className="ins-sidebar-icon">
              {item.icon}
            </span>

            {expanded && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* ===== Bottom Section ===== */}
      <div className="ins-sidebar-footer">
        <button
          type="button"
          className="ins-theme-toggle"
          onClick={onToggleTheme}
          title={
            theme === "light"
              ? "Switch to Dark Mode"
              : "Switch to Light Mode"
          }
        >
          <span className="ins-sidebar-icon">
            {theme === "light" ? "☾" : "☀"}
          </span>

          {expanded && (
            <span>
              {theme === "light" ? "Dark Mode" : "Light Mode"}
            </span>
          )}
        </button>
        
        <button
            type="button"
            classname="ins-sidebar-bottom"
            onClick={onEditProfile}
            title="Edit Profile"
          >
            <span className="ins-sidebar-avatar">
              {(user?.name || "S").charAt(0).toUpperCase()}
            </span>

            {expanded && (
              <span>
                <strong>{user?.name || "Student"}</strong>
                <small>{user?.email || "My Account"}</small>
              </span>
            )}
        </button>

        <button
          type="button"
          className="ins-theme-toggle"
          onClick={onLogout}
          title="Log out"
        >
          <span className="ins-sidebar-icon">↪</span>
          {expanded && <span>Log out</span>}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
