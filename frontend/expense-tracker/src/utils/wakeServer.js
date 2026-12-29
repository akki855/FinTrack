import axios from 'axios';
import { BASE_URL } from './apiPaths';

let pending;
async function checkServer() {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    try {
      const response = await axios.get(BASE_URL + '/api/health', {
        timeout: Math.max(1, Math.min(15000, deadline - Date.now()))
      });
      if (response.data?.success === true) return true;
    } catch (error) {
      const status = error.response?.status;
      if (status >= 400 && status < 500 && ![408, 429].includes(status)) return false;
    }
    await new Promise(resolve => setTimeout(resolve, Math.min(5000, deadline - Date.now())));
  }
  return false;
}

export function wakeServer() {
  if (!pending) pending = checkServer().finally(() => { pending = null; });
  return pending;
}
