import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { postsService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';
import LoadError from '../components/LoadError';
import NotFound from './NotFound';
import usePost from '../hooks/usePost';
import usePageTitle from '../hooks/usePageTitle';
import styles from './PostDetail.module.css';

function formatDate(value) {
  return new Date(value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

// Começo do texto, numa linha só, para a meta description
function summarize(text, max = 160) {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

// Editado mais de 1 min depois de publicado
function wasEdited(post) {
  if (!post.updated_at) return false; // a API antiga não manda o updated_at
  return new Date(post.updated_at) - new Date(post.created_at) > 60 * 1000;
}

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { status, post, retry } = usePost(id);
  const [failedImage, setFailedImage] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  usePageTitle(
    post?.title || (status === 'notfound' ? 'Post não encontrado' : null),
    post ? summarize(post.content) : undefined,
  );

  async function handleDelete() {
    if (!window.confirm('Tem certeza que deseja deletar este post?')) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await postsService.delete(id);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err.response?.data?.error || 'Erro ao deletar post.');
      setDeleting(false);
    }
  }

  if (status === 'loading') return <Loading label="Carregando post..." />;
  if (status === 'notfound') {
    return (
      <NotFound
        title="Post não encontrado"
        message="Ele pode ter sido apagado, ou o link está errado."
      />
    );
  }
  if (status === 'error') {
    return (
      <div className={`container ${styles.page}`}>
        <Link to="/" className={styles.back}>
          ← Todos os posts
        </Link>
        <LoadError message="Não foi possível carregar o post." onRetry={retry} />
      </div>
    );
  }

  const canEdit = user && (user.id === post.author_id || user.role === 'admin');
  const showImage = Boolean(post.image_url) && failedImage !== post.image_url;

  return (
    <article className={`container ${styles.page}`}>
      <Link to="/" className={styles.back}>
        ← Todos os posts
      </Link>

      {showImage && (
        <div className={styles.hero}>
          <img
            src={post.image_url}
            alt={post.title}
            className={styles.heroImg}
            onError={() => setFailedImage(post.image_url)}
          />
        </div>
      )}

      <div className={styles.meta}>
        <span className="tag">{post.category}</span>
        <time className={styles.date} dateTime={post.created_at}>
          {formatDate(post.created_at)}
        </time>
        <span className={styles.author}>por {post.author_name}</span>
        {wasEdited(post) && (
          <span className={styles.author}>
            editado em <time dateTime={post.updated_at}>{formatDate(post.updated_at)}</time>
          </span>
        )}
      </div>

      <h1 className={styles.title}>{post.title}</h1>

      <div className={styles.content}>
        {post.content.split('\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      {canEdit && (
        <div className={styles.actions}>
          {deleteError && (
            <div className="alert alert-error" role="alert">
              {deleteError}
            </div>
          )}
          <div className={styles.buttons}>
            <Link to={`/posts/${post.id}/edit`} className="btn btn-outline">
              ✏️ Editar
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              className={`btn btn-outline ${styles.danger}`}
              disabled={deleting}
            >
              {deleting ? 'Deletando...' : '🗑 Deletar'}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
