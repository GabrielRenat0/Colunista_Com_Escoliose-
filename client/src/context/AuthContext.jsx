import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null; // conteúdo corrompido no localStorage
  }
}

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // Recupera a sessão ao iniciar e confere o token com a API
  useEffect(() => {
    const storedUser  = readStoredUser();
    const storedToken = localStorage.getItem('token');
    if (!storedUser || !storedToken) {
      clearSession();
      setLoading(false);
      return;
    }

    // Mostra o usuário salvo na hora (sem esperar o cold start da API)...
    setUser(storedUser);
    setLoading(false);

    // ...e valida em segundo plano. Um 401 dispara 'auth:logout' (ver api.js);
    // um erro de rede mantém a sessão local.
    authService.me()
      .then(({ data }) => {
        localStorage.setItem('user', JSON.stringify(data));
        setUser(data);
      })
      .catch(() => {});
  }, []);

  // Sessão encerrada pelo interceptor do axios (token expirado/inválido)
  useEffect(() => {
    const handleLogout = () => setUser(null);
    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, []);

  async function login(email, password) {
    const { data } = await authService.login(email, password);
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  async function register(name, email, password) {
    const { data } = await authService.register(name, email, password);
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
