import { Link, useParams } from 'react-router';
import PostForm from '../components/PostForm';
import Loading from '../components/Loading';
import LoadError from '../components/LoadError';
import NotFound from './NotFound';
import { postsService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePost from '../hooks/usePost';
import usePageTitle from '../hooks/usePageTitle';
import styles from './PostFormPage.module.css';

export default function EditPost() {
  const { id } = useParams();
  const { user } = useAuth();
  const { status, post, retry } = usePost(id);

  usePageTitle(status === 'notfound' ? 'Post não encontrado' : 'Editar post');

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
        <LoadError message="Não foi possível carregar o post." onRetry={retry} />
      </div>
    );
  }

  // A API também confere (403); aqui é só para não mostrar um formulário inútil
  const canEdit = user && (user.id === post.author_id || user.role === 'admin');
  if (!canEdit) {
    return (
      <div className={`container ${styles.page}`}>
        <h1 className={styles.title}>Sem permissão</h1>
        <p className={styles.sub}>Só quem escreveu o post (ou um admin) pode editá-lo.</p>
        <Link to={`/posts/${post.id}`} className="btn btn-outline">
          ← Voltar para o post
        </Link>
      </div>
    );
  }

  async function savePost(changes) {
    await postsService.update(post.id, changes);
    return post.id;
  }

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>✏️ Editar Post</h1>
      <p className={styles.sub}>Altere o que precisar e salve</p>

      <PostForm
        post={post}
        onSubmit={savePost}
        submitLabel="💾 Salvar alterações"
        busyLabel="Salvando..."
        successMessage="Post atualizado com sucesso!"
        cancelTo={`/posts/${post.id}`}
      />
    </div>
  );
}
