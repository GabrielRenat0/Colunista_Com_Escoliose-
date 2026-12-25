import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { mockApi } from './test/mockApi';

const USER = { id: 7, name: 'Ana', email: 'ana@teste.dev', role: 'user' };

describe('App: rota protegida', () => {
  it('sem login, /new-post leva ao login e, depois de entrar, volta para /new-post', async () => {
    window.history.pushState({}, '', '/new-post');
    mockApi(({ url }) => {
      if (url === '/auth/login') return [200, { user: USER, token: 'token-novo' }];
      if (url === '/categories') return [200, [{ id: 9, name: 'Geral', slug: 'geral' }]];
      return undefined;
    });
    render(<App />);
    const user = userEvent.setup();

    expect(await screen.findByRole('heading', { name: /Entrar/ })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');

    await user.type(screen.getByLabelText('E-mail'), USER.email);
    await user.type(screen.getByLabelText('Senha'), 'senha-forte-1');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(window.location.pathname).toBe('/new-post'));
    expect(await screen.findByRole('heading', { name: /Novo Post/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Título *')).toBeInTheDocument();
  });
});
