import { CheckCircle, Info, AlertCircle, AlertTriangle, X } from "lucide-react";
import { useToastState } from "../../context/ToastContext.jsx";

const ICONS = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

export default function ToastContainer() {
  const { toasts, remove } = useToastState();

  return (
    <div className="toast-container">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type] || Info;
        return (
          <div key={toast.id} className={`toast toast--${toast.type}`}>
            <Icon size={18} className="toast__icon" />
            <span className="toast__message">{toast.message}</span>
            <button className="toast__close" onClick={() => remove(toast.id)} type="button">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
