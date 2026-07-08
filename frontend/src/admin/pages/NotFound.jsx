import React from "react";
import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="not-found-page">
      <div className="not-found-icon">
        <Compass size={30} />
      </div>
      <h1>404</h1>
      <p>The page you're looking for doesn't exist. It may have moved or been removed.</p>
      <Link to="/admin/dashboard" className="btn btn-primary">
        Back to Dashboard
      </Link>
    </div>
  );
}
