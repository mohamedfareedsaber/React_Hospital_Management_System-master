import axios from "axios";

const base = (import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: base,
  withCredentials: true,
  timeout: 10000,
});