const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://beansstalk-backend.onrender.com/api";

export const CONFIG = {
  API_BASE_URL: API_URL.replace(/\/+$/, ""),

  ROUTES: {
    LOGIN: "/login",
    REGISTER: "/register",
    DASHBOARD: "/dashboard",
  },
};