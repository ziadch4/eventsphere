import { Navigate } from "react-router-dom";

// Redirect to the unified organization registration/settings page
export default function OrganizerSettingsPage() {
  return <Navigate to="/register-organization" replace />;
}
