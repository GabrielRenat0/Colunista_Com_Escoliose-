import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import PostCard from '../components/PostCard';
import Loading from '../components/Loading';
import LoadError from '../components/LoadError';
import SlowNotice from '../components/SlowNotice';
import { postsService } from '../services/api';
import useCategories from '../hooks/useCategories';
import usePageTitle from '../hooks/usePageTitle';
import styles from './Home.module.css';

const PAGE_SIZE = 9;

// ?pagina=2 vira 2. O que não for um inteiro positivo vira 1.
function parsePage(value) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

// Endereço da Home com o filtro e a página. Os valores padrão (todas as
// categorias, página 1) ficam fora da URL.
function homeUrl(category, page = 1) {
  const params = new URLSearchParams();
  if (category) params.set('categoria', category);
  if (page > 1) params.set('pagina', String(page));
  const query = params.toString();
  return query ? `/?${query}` : '/';
}

export default function Home() {
  // O filtro e a página ficam na URL (/?categoria=MMA&pagina=2): o link pode
  // ser compartilhado e o botão voltar do navegador funciona.
  const [searchParams] = useSearchParams();
  const category = searchParams.get('categoria') || '';
  const page = parsePage(searchParams.get('pagina'));

  usePageTitle(category || null);

  // Sem as categorias (carregando ou erro), o filtro mostra só "Todos" e a
  // categoria da URL, se houver.
  const { categories } = useCategories();
  const filters = (categories || []).map((c) => c.name);
  if (category && !filters.includes(category)) filters.push(category);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true; // ignora a resposta de um filtro que já foi trocado
    setLoading(true);
    setError('');

    const params = { page, limit: PAGE_SIZE };
    if (category) params.category = category;

    postsService
      .getAll(params)
      .then(({ data }) => {
        if (!active) return;
        setPosts(data.posts);
        setPagination(data.pagination);
      })
      .catch(() => {
        if (!active) return;
        setPosts([]);
        setPagination(null);
        setError('Não foi possível carregar os posts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, page, attempt]);

  const totalPages = pagination?.totalPages || 0;

  return (
    <div className={`container ${styles.page}`}>
      {/* Hero */}
      <header className={styles.hero}>
        <h1 className={styles.heroTitle}>
          📰 Colunista<span className={styles.accent}> com Escoliose</span>
        </h1>
        <p className={styles.heroSub}>As melhores notícias do mundo esportivo</p>
      </header>

      {/* Filtro de categorias */}
      <nav className={styles.filters} aria-label="Categorias">
        <FilterLink to={homeUrl('')} active={!category}>
          Todos
        </FilterLink>
        {filters.map((name) => (
          <FilterLink key={name} to={homeUrl(name)} active={category === name}>
            {name}
          </FilterLink>
        ))}
      </nav>

      {/* Primeira carga: só o aviso. Nas trocas de filtro ou de página, os
          posts anteriores ficam esmaecidos até os novos chegarem. */}
      {loading && posts.length === 0 && <Loading label="Carregando posts..." />}
      {loading && posts.length > 0 && <SlowNotice active />}
      {error && <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />}

      {!loading &&
        !error &&
        posts.length === 0 &&
        (page > 1 ? (
          <p className={styles.status}>
            Esta página não tem posts. <Link to={homeUrl(category)}>Ir para a primeira página</Link>
          </p>
        ) : (
          <p className={styles.status}>Nenhum post encontrado para esta categoria.</p>
        ))}

      <div className={`${styles.grid} ${loading ? styles.stale : ''}`} aria-busy={loading}>
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {/* Paginação (some numa página além do fim, que já mostra o link
          para a primeira) */}
      {totalPages > 1 && page <= totalPages && (
        <nav className={styles.pagination} aria-label="Paginação">
          <PageLink to={homeUrl(category, page - 1)} disabled={page <= 1}>
            ← Anterior
          </PageLink>
          <span className={styles.pageInfo}>
            Página {page} de {totalPages}
          </span>
          <PageLink to={homeUrl(category, page + 1)} disabled={page >= totalPages}>
            Próxima →
          </PageLink>
        </nav>
      )}
    </div>
  );
}

function FilterLink({ to, active, children }) {
  return (
    <Link
      to={to}
      className={active ? `${styles.filter} ${styles.filterActive}` : styles.filter}
      aria-current={active ? 'page' : undefined}
    >
      {children}
    </Link>
  );
}

// Na primeira e na última página, o botão fica desativado (sem link)
function PageLink({ to, disabled, children }) {
  if (disabled) {
    return (
      <span className="btn btn-outline" aria-disabled="true">
        {children}
      </span>
    );
  }
  return (
    <Link to={to} className="btn btn-outline">
      {children}
    </Link>
  );
}
