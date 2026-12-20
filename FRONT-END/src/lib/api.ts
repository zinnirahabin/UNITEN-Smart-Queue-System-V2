// Central API configuration for local development and deployment.
// Set VITE_API_URL in your frontend .env file when using a deployed backend.
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

export const API_URL = (
  configuredApiUrl || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");
