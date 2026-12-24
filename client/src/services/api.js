import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  
});

// Injeta token JWT em todas as requisições
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Token expirado ou inválido: encerra a sessão sem recarregar a página.
// Em login/cadastro, o 401 significa só "credenciais inválidas", e a própria
// tela mostra a mensagem, por isso essas rotas ficam de fora.
const AUTH_ROUTES = ['/auth/login', '/auth/register'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthRoute = AUTH_ROUTES.some((route) => url.startsWith(route));
    if (error.response?.status === 401 && !isAuthRoute && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth:logout')); // o AuthContext escuta e limpa o usuário
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────
export const authService = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }),
  register: (name, email, password) =>
    api.post('/auth/register', { name, email, password }),
  me: () =>
    api.get('/auth/me'),
  logout: () =>
    api.post('/auth/logout'),
};

// ── Posts ─────────────────────────────────────────────────────
export const postsService = {
  getAll: (params) =>
    api.get('/posts', { params }),
  getById: (id) =>
    api.get(`/posts/${id}`),
  create: (data) =>
    api.post('/posts', data),
  update: (id, data) =>
    api.put(`/posts/${id}`, data),
  delete: (id) =>
    api.delete(`/posts/${id}`),
};

// ── Categorias ────────────────────────────────────────────────
export const categoriesService = {
  getAll: () =>
    api.get('/categories'),
};

export default api;
