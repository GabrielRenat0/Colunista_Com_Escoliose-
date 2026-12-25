import { describe, it, expect, vi, afterEach } from 'vitest';
import { authService, postsService } from './api';
import { mockApi } from '../test/mockApi';

function startSession() {
  localStorage.setItem('token', 'token-salvo');
  localStorage.setItem('user', JSON.stringify({ id: 1, name: 'Ana' }));
}

// Escuta o aviso que o api.js manda para o AuthContext.
function listenLogout() {
  const listener = vi.fn();
  window.addEventListener('auth:logout', listener);
  return listener;
}

describe('services/api', () => {
  let listener;
  afterEach(() => window.removeEventListener('auth:logout', listener));

  it('manda o token salvo no cabeçalho Authorization', async () => {
    startSession();
    const calls = mockApi(() => [200, { posts: [] }]);

    await postsService.getAll({ page: 1 });
    expect(calls[0].headers.Authorization).toBe('Bearer token-salvo');
  });

  it('sem token, não manda o cabeçalho', async () => {
    const calls = mockApi(() => [200, { posts: [] }]);

    await postsService.getAll();
    expect(calls[0].headers.Authorization).toBeUndefined();
  });

  it('um 401 numa rota protegida encerra a sessão e avisa o AuthContext', async () => {
    startSession();
    listener = listenLogout();
    mockApi(() => [401, { error: 'Token inválido ou expirado' }]);

    await expect(postsService.create({ title: 'T' })).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  // Bug 1.1: o 401 de "senha errada" encerrava a sessão e recarregava a
  // página, e a mensagem de erro sumia.
  it.each([
    ['login', () => authService.login('ana@teste.dev', 'errada')],
    ['cadastro', () => authService.register('Ana', 'ana@teste.dev', 'senha-forte-1')],
  ])('um 401 no %s não mexe na sessão', async (_, call) => {
    startSession();
    listener = listenLogout();
    mockApi(() => [401, { error: 'Credenciais inválidas' }]);

    await expect(call()).rejects.toMatchObject({
      response: { data: { error: 'Credenciais inválidas' } },
    });
    expect(localStorage.getItem('token')).toBe('token-salvo');
    expect(listener).not.toHaveBeenCalled();
  });

  it('outros erros (500) não encerram a sessão', async () => {
    startSession();
    listener = listenLogout();
    mockApi(() => [500, { error: 'Erro interno do servidor' }]);

    await expect(postsService.getById(1)).rejects.toBeDefined();
    expect(localStorage.getItem('token')).toBe('token-salvo');
    expect(listener).not.toHaveBeenCalled();
  });
});
