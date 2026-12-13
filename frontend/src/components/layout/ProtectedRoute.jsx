import { Navigate, Outlet, useLocation } from "react-router";

function ProtectedRoute({ currentUser, isCheckingSession }) {
  const location = useLocation();

  if (isCheckingSession) {
    return <p>Checking session...</p>;
  }

  if (!currentUser) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;