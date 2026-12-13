import { Outlet, useLocation } from "react-router";
import Sidebar from "./Sidebar";
import Header from "./Header";

function StudyLayout({
  currentUser,
  onLogout,
  onEditProfile,
  theme,
  onToggleTheme
}) {
  const location = useLocation();

  return (
    <div className="study-app" style={{ minHeight: "100vh" }}>
      <Sidebar
        header={
          <Header isDashboard={location.pathname === "/study"} />
        }
        user={currentUser}
        onLogout={onLogout}
        onEditProfile={onEditProfile}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <div className="study-content">
        <Outlet />
      </div>
    </div>
  );
}

export default StudyLayout;