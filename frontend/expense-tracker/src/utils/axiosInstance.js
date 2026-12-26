import axios from 'axios';
import { BASE_URL} from './apiPaths';

const axiosInstance = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
});

// Adding a request interceptor to include the token in headers
axiosInstance.interceptors.request.use(
    (config) => {
        const accessToken = localStorage.getItem('token');
        if (accessToken) {
            config.headers['Authorization'] = `Bearer ${accessToken}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Adding a response interceptor to handle responses globally

axiosInstance.interceptors.response.use(response=>response,error=>{
    if(error.response?.status===401 && error.config?.headers?.Authorization==='Bearer '+localStorage.getItem('token')){
        localStorage.removeItem('token');
        window.location.replace('/login');
    }
    return Promise.reject(error);
});
export default axiosInstance;
