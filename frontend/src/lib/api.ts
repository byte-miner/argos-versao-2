
import axios from 'axios';

const api = axios.create({
    // Fix: Cast import.meta to `any` to access Vite environment variables without causing a TypeScript error.
    baseURL: (import.meta as any).env.VITE_API_BASE_URL || 'http://localhost:8000/api',
    withCredentials: true, // Importante para o Sanctum
    headers: {
        'Accept': 'application/json',
    }
});

// Interceptor para adicionar o token de autenticação em cada requisição
api.interceptors.request.use(config => {
    const token = localStorage.getItem('AUTH_TOKEN');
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
      localStorage.removeItem('AUTH_TOKEN');
      // Redireciona para a página de login
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);


export default api;