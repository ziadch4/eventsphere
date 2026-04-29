import { useLocation } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import ToastContainer from "../common/Toast.jsx";
import { ToastProvider } from "../../context/ToastContext.jsx";

export default function AppLayout({ children }) {
  const location = useLocation();

  return (
    <ToastProvider>
      <div className="app-shell">
        <Navbar />
        <main className="app-main page-enter" key={location.pathname}>
          {children}
        </main>
        <ToastContainer />
      </div>
    </ToastProvider>
  );
}
