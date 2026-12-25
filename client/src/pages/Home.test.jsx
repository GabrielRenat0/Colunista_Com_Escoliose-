import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router';
import Home from './Home';
import { mockApi } from '../test/mockApi';

const CATEGORIES = [
  { id: 1, name: 'Futebol', slug: 'futebol' },
  { id: 5, name: 'MMA', slug: 'mma' },
  { id: 8, name: 'Natação', slug: 'natacao' },
];

const post = (id, title, category) => ({
  id,
  title,
  category,
  excerpt: 'Resumo do post',
  image_url: null,
  created_at: '2026-01-02T12:00:00Z',
  author_id: 1,
  author_name: 'Ana',
});
const POSTS = [post(1, 'Gol de placa', 'Futebol'), post(2, 'Nocaute no primeiro round', 'MMA')];

// API com as categorias acima. Os posts passam por `postsResponse`, que
// recebe os parâmetros da busca.
function apiWithPosts(postsResponse) {
  return mockApi(({ url, params }) => {
    if (url === '/categories') return [200, CATEGORIES];
    if (url === '/posts') return postsResponse(params);
    return undefined;
  });
}

const filtered = (params) => {
  const posts = POSTS.filter((p) => !params.category || p.category === params.category);
  return [200, { posts, pagination: { total: posts.length, page: 1, limit: 9, totalPages: 1 } }];
};

function renderHome(url = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </MemoryRouter>,
  );
}

const filterNav = () => screen.getByRole('navigation', { name: 'Categorias' });
const filter = (name) => within(filterNav()).getByRole('link', { name });
const postCalls = (calls) => calls.filter((c) => c.url === '/posts');

describe('Home: filtro de categoria', () => {
  it('a categoria da URL filtra os posts e fica marcada', async () => {
    const calls = apiWithPosts(filtered);
    renderHome('/?categoria=MMA');

    expect(
      await screen.findByRole('link', { name: 'Nocaute no primeiro round' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Gol de placa' })).not.toBeInTheDocument();
    expect(postCalls(calls)[0].params).toEqual({ page: 1, limit: 9, category: 'MMA' });

    expect(await within(filterNav()).findByRole('link', { name: 'Futebol' })).toBeInTheDocument();
    expect(filter('MMA')).toHaveAttribute('aria-current', 'page');
    expect(filter('Todos')).not.toHaveAttribute('aria-current');
    expect(document.title).toBe('MMA | Colunista com Escoliose');
  });

  it('trocar de filtro busca de novo e "Todos" tira o filtro', async () => {
    const calls = apiWithPosts(filtered);
    renderHome('/?categoria=MMA');
    const user = userEvent.setup();
    await screen.findByRole('link', { name: 'Nocaute no primeiro round' });

    await user.click(await within(filterNav()).findByRole('link', { name: 'Futebol' }));
    expect(await screen.findByRole('link', { name: 'Gol de placa' })).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Nocaute no primeiro round' }),
    ).not.toBeInTheDocument();
    expect(postCalls(calls).at(-1).params).toEqual({ page: 1, limit: 9, category: 'Futebol' });
    expect(filter('Futebol')).toHaveAttribute('aria-current', 'page');

    await user.click(filter('Todos'));
    expect(
      await screen.findByRole('link', { name: 'Nocaute no primeiro round' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gol de placa' })).toBeInTheDocument();
    expect(postCalls(calls).at(-1).params).toEqual({ page: 1, limit: 9 });
    expect(filter('Todos')).toHaveAttribute('aria-current', 'page');
  });

  it('avisa quando a categoria não tem posts', async () => {
    apiWithPosts(filtered);
    renderHome(`/?categoria=${encodeURIComponent('Natação')}`);

    expect(
      await screen.findByText('Nenhum post encontrado para esta categoria.'),
    ).toBeInTheDocument();
  });

  it('se a busca falhar, mostra o erro e "Tentar de novo" busca outra vez', async () => {
    let failures = 1;
    apiWithPosts((params) =>
      failures-- > 0 ? [500, { error: 'Erro ao buscar posts' }] : filtered(params),
    );
    renderHome();
    const user = userEvent.setup();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os posts.',
    );
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('link', { name: 'Gol de placa' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('a paginação mantém o filtro no link da próxima página', async () => {
    apiWithPosts(() => [
      200,
      { posts: [POSTS[1]], pagination: { total: 12, page: 1, limit: 9, totalPages: 2 } },
    ]);
    renderHome('/?categoria=MMA');

    const pagination = await screen.findByRole('navigation', { name: 'Paginação' });
    expect(within(pagination).getByText('Página 1 de 2')).toBeInTheDocument();
    expect(within(pagination).getByRole('link', { name: 'Próxima →' })).toHaveAttribute(
      'href',
      '/?categoria=MMA&pagina=2',
    );
  });
});
