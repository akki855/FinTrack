import axios from 'axios';
import { BASE_URL } from './apiPaths';

let wakePromise = null;

async function checkServer() {
    for (let i = 1; i <= 6; i++) {
        try {
            const response = await axios.get(
                `${BASE_URL}/api/health`,
                {
                    timeout: 12000
                }
            );

            if (response.data?.success === true) {
                return true;
            }
        } catch {
            console.log(`Server wake-up attempt ${i} failed`);
        }

        if (i < 6) {
            await new Promise(resolve => {
                setTimeout(resolve, 3000);
            });
        }
    }

    return false;
}

export function wakeServer() {
    if (!wakePromise) {
        wakePromise = checkServer().finally(() => {
            wakePromise = null;
        });
    }

    return wakePromise;
}