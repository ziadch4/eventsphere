import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://eventsphere1-4ccw.onrender.com/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ems_token");
  config.headers["Cache-Control"] = "no-cache";
  config.headers.Pragma = "no-cache";
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthFormRequest =
      error.config?.url?.includes("/auth/login") || error.config?.url?.includes("/auth/register");

    if (error.response?.status === 401 && !isAuthFormRequest) {
      localStorage.removeItem("ems_token");
      localStorage.removeItem("ems_user");
      window.dispatchEvent(new CustomEvent("ems:session-expired"));
    }
    return Promise.reject(error);
  }
);

export default api;
