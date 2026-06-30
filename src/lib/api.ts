import axios from 'axios';

// Instância unificada para o Express
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

api.interceptors.response.use(
  (response) => response, 
  async(error) => {
    const originalRequest = error.config;
    if (((error.response.status === 403) || (error.response.status === 401))  && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const response = await api.post('/accounts/refresh', {}, { withCredentials: true });
        const { accessToken } = response.data;
        localStorage.setItem('accessToken', accessToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        forceLogout();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

function forceLogout() {
  // 1. Remove os dados de autenticação locais
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');

  // 2. Redireciona o usuário para a tela de autenticação
  // Como estamos fora do contexto do React (dentro de uma biblioteca pura), usamos o redirecionamento nativo
  if (window.location.pathname !== '/auth') {
    window.location.href = '/auth';
  }
}