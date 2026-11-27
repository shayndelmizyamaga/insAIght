import { useRef, useState } from "react";
import insightLogo from "../../assets/insAIght-logo.png";
import "./Sidebar.css";

const menuItems = [
  { label: "Dashboard", icon: "home", page: "dashboard" },
  { label: "Generate Notes", icon: "sparkle", page: "input" },
  { label: "My Notes", icon: "notes", page: "summary" },
  { label: "Quizzes", icon: "pencil", page: "quiz-gen" },
  { label: "Retake (Weak Topics)", icon: "target", page: "results" },
];

function SidebarIcon({ name }) {
  const shapes = {
    home: <path fill="currentColor" stroke="none" d="M2 10.8 12 2l10 8.8-1.6 1.8-1.4-1.2V21h-5v-6h-4v6H5v-9.6l-1.4 1.2Z" />,
    sparkle: <path fill="currentColor" stroke="none" d="M12 0c1.4 8.1 3.9 10.6 12 12-8.1 1.4-10.6 3.9-12 12C10.6 15.9 8.1 13.4 0 12 8.1 10.6 10.6 8.1 12 0Z" />,
    notes: <><path fill="currentColor" stroke="none" d="M5 2h9l5 5v15H5z" /><path className="ins-sidebar-note-detail" strokeWidth="1.2" d="M14 2v5h5M8 10h8m-8 3h8m-8 3h8m-8 3h8" /></>,
    pencil: <path fill="currentColor" stroke="none" d="m16.8 3.2 4 4a1.5 1.5 0 0 1 0 2.1l-1.7 1.7-6.1-6.1 1.7-1.7a1.5 1.5 0 0 1 2.1 0ZM12 5.9l6.1 6.1-8.5 8.5-6.6 1.5L4.5 15Z" />,
    target: <><path d="M19.2 10a9 9 0 1 1-5.2-5.2M16.5 11a6 6 0 1 1-3.5-3.5" /><path d="m12 12 8-8m-3 0h3v3" /><circle cx="12" cy="12" r="2" /></>,
    moon: <path fill="currentColor" stroke="none" d="M21.4 14.3A9.8 9.8 0 0 1 9.7 2.6 10 10 0 1 0 21.4 14.3Z" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
    account: <><circle fill="currentColor" stroke="none" cx="12" cy="7" r="4.1" /><path fill="currentColor" stroke="none" d="M3 22c0-5.6 3.6-9 9-9s9 3.4 9 9a19 19 0 0 1-18 0Z" /></>,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {shapes[name]}
    </svg>
  );
}

function Sidebar({ header, page, user, onLogout, onNavigate, theme = "light", onToggleTheme, onEditProfile }) {
  const [expanded, setExpanded] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountButton = useRef(null);
  const themeLabel = theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode";
  const userName = user?.name || user?.firstName || "Student";

  return (
    <>
      <div className="study-banner">
        {header}
        <button
          type="button"
          className="study-banner-logo"
          aria-label={expanded ? "Collapse insAIght navigation" : "Expand insAIght navigation"}
          aria-expanded={expanded}
          aria-controls="ins-sidebar"
          onClick={() => {
            setExpanded((previous) => !previous);
            setAccountOpen(false);
          }}
        >
          <img src={insightLogo} alt="" />
          <span className="study-banner-wordmark" aria-hidden="true">ins<span>AI</span>ght</span>
        </button>
      </div>
      <aside
        id="ins-sidebar"
        className={`ins-sidebar${expanded ? " ins-sidebar-expanded" : ""}`}
        aria-label="Study sidebar"
      >
        <nav className="ins-sidebar-nav" aria-label="Study navigation">
          <div className="ins-sidebar-links">
            {menuItems.map(({ label, icon, page: destination }) => (
              <button
                key={destination}
                type="button"
                className="ins-sidebar-link"
                aria-current={page === destination ? "page" : undefined}
                aria-label={label}
                onClick={() => {
                  setAccountOpen(false);
                  onNavigate(destination);
                }}
              >
                <span className="ins-sidebar-icon"><SidebarIcon name={icon} /></span>
                <span className="ins-sidebar-label" aria-hidden="true">{label}</span>
              </button>
            ))}
          </div>
        </nav>

        <div
          className="ins-sidebar-utility"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && accountOpen) {
              event.stopPropagation();
              setAccountOpen(false);
              accountButton.current.focus();
            }
          }}
        >
          <button type="button" className="ins-sidebar-link" onClick={onToggleTheme} aria-label={themeLabel}>
            <span className="ins-sidebar-icon"><SidebarIcon name={theme === "light" ? "moon" : "sun"} /></span>
            <span className="ins-sidebar-label" aria-hidden="true">{theme === "light" ? "Dark Mode" : "Light Mode"}</span>
          </button>
          <button
            ref={accountButton}
            type="button"
            className="ins-sidebar-link ins-sidebar-account"
            onClick={() => setAccountOpen((previous) => !previous)}
            aria-label={`Account for ${userName}`}
            aria-expanded={accountOpen}
            aria-controls={accountOpen ? "ins-sidebar-profile" : undefined}
          >
            <span className="ins-sidebar-icon"><SidebarIcon name="account" /></span>
            <span className="ins-sidebar-label" aria-hidden="true">{userName}</span>
          </button>
          {accountOpen && (
            <div className="ins-sidebar-profile" id="ins-sidebar-profile">
              <button type="button" onClick={() => {
                setAccountOpen(false);
                onEditProfile();
              }}>Edit Profile</button>
              <button type="button" onClick={onLogout}>Log out</button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
