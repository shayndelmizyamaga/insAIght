import { Link } from "react-router";

function NotFoundPage() {
  return (
    <div style={{ textAlign: "center", padding: "60px 20px" }}>
      <h1>404</h1>
      <h2>Page Not Found</h2>

      <p>The page you are looking for does not exist.</p>

      <Link to="/">Go Back to Home</Link>
    </div>
  );
}

export default NotFoundPage;