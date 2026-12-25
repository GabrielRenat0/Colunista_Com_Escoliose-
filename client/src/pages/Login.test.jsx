import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router';
import { AuthProvider } from '../context/AuthContext';
import Login from './Login';
import { mockApi, NETWORK_ERROR } from '../test/mockApi';

const USER = { id: 7, name: 'Ana', email: 'ana@teste.dev', role: 'user' };

function renderLogin(state) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<p>Página inicial</p>} />
          <Route path="/new-post" element={<p>Página de novo post</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

async function fillAndSubmit(email = 'ana@teste.dev', password = 'senha-forte-1') {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-mail'), email);
  await user.type(screen.getByLabelText('Senha'), password);
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('Login', () => {
  // Bug 1.1: com a senha errada, a página recarregava e a mensagem sumia.
  it('com a senha errada, mostra a mensagem da API e mantém o que foi digitado', async () => {
    const calls = mockApi(() => [401, { error: 'Credenciais inválidas' }]);
    renderLogin();

    await fillAndSubmit('ana@teste.dev', 'senha-errada');

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciais inválidas');
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@teste.dev');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      method: 'post',
      url: '/auth/login',
      data: { email: 'ana@teste.dev', password: 'senha-errada' },
    });
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('sem resposta da API, mostra uma mensagem genérica', async () => {
    mockApi(() => NETWORK_ERROR);
    renderLogin();

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Erro ao fazer login. Tente novamente.',
    );
  });

  it('depois de entrar, volta para a página que pediu o login', async () => {
    mockApi(() => [200, { user: USER, token: 'token-novo' }]);
    renderLogin({ from: { pathname: '/new-post' } });

    await fillAndSubmit();

    expect(await screen.findByText('Página de novo post')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBe('token-novo');
    expect(JSON.parse(localStorage.getItem('user'))).toEqual(USER);
  });

  it('sem página de origem, vai para a Home', async () => {
    mockApi(() => [200, { user: USER, token: 'token-novo' }]);
    renderLogin();

    await fillAndSubmit();

    expect(await screen.findByText('Página inicial')).toBeInTheDocument();
  });
});
