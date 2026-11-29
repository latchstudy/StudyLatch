import { api } from '../../../backend/server.mjs';

export default function handler(request, response) {
  api.emit('request', request, response);
}
