
import axios from 'axios';

const resolveBaseURL = (): string => {
    const envUrl = (import.meta as any).env.VITE_API_BASE_URL as string | undefined;
    if (envUrl && envUrl.trim() !== '') {
        return envUrl;
    }

    if (typeof window !== 'undefined') {
        const hostname = window.location.hostname;
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return 'http://localhost:8000/api';
        }
    }

    return 'https://api.fernandokerber.com/api';
};

const api = axios.create({
    baseURL: resolveBaseURL(),
    withCredentials: true, // Importante para o Sanctum
    headers: {
        'Accept': 'application/json',
    }
});

// Interceptor para adicionar o token de autenticação em cada requisição
api.interceptors.request.use(config => {
    const token = localStorage.getItem('AUTH_TOKEN') ?? sessionStorage.getItem('AUTH_TOKEN');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Opcional: Interceptor para lidar com erros 401 (não autorizado)
// e deslogar o usuário, limpando o token.
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      const bypassRedirect = requestUrl.includes('/remember');

      localStorage.removeItem('AUTH_TOKEN');
      sessionStorage.removeItem('AUTH_TOKEN');

      if (!bypassRedirect) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);


export default api;
