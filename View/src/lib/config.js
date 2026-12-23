export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_URL ||
  (import.meta.env.PROD ? "https://packport.onrender.com" : "http://localhost:5600");
