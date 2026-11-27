import { api } from '../backend/server.mjs';

// Vercel's Node.js function handler delegates the incoming request to the
// existing API request listener. The backend is executed inside this function;
// no separate BACKEND_ORIGIN service is required.
export default function handler(request, response) {
  api.emit('request', request, response);
}
