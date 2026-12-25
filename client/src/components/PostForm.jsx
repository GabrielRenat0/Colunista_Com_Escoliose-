import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import useCategories from '../hooks/useCategories';
import SlowNotice from './SlowNotice';
import styles from './PostForm.module.css';

const FIELDS = ['title', 'category', 'image_url', 'content'];

// Tempo da mensagem de sucesso antes de abrir o post
const SUCCESS_DELAY_MS = 1200;

// Se a API não devolver as categorias, ainda dá para publicar em "Geral".
const FALLBACK_CATEGORIES = [{ name: 'Geral' }];

function toText(value) {
  return typeof value === 'string' ? value : '';
}

// Formulário de post, usado para criar (NewPost) e para editar (EditPost).
//   post:     o post a editar; sem ele, o formulário cria um post novo.
//   onSubmit: recebe os campos, grava e devolve o id do post. Na edição,
//             recebe só os campos que mudaram, para um post antigo (salvo
//             antes das regras de validação atuais) continuar editável.
export default function PostForm({
  post,
  onSubmit,
  submitLabel,
  busyLabel,
  successMessage,
  cancelTo,
}) {
  const navigate = useNavigate();
  const isEdit = Boolean(post);

  const [initial] = useState(() => ({
    title: toText(post?.title),
    category: toText(post?.category),
    image_url: toText(post?.image_url),
    content: toText(post?.content),
  }));
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState('idle'); // idle | saving | done
  const [error, setError] = useState('');
  const [failedPreview, setFailedPreview] = useState(null);

  // Trava contra envio duplo. O estado só muda na próxima renderização; o ref
  // muda na hora, então segura até dois envios seguidos no mesmo instante.
  const sending = useRef(false);

  // Depois de sair da tela, não navega mais nem agenda nada
  const mounted = useRef(false);
  const timer = useRef(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const { categories, error: categoriesError } = useCategories();
  let options = (categoriesError ? FALLBACK_CATEGORIES : categories) || [];
  // Na edição, a categoria atual sempre aparece, mesmo fora da lista
  if (initial.category && !options.some((c) => c.name === initial.category)) {
    options = [{ name: initial.category }, ...options];
  }
  // category vazio = a primeira da lista (Futebol), escolhida quando ela chegar
  const selectedCategory = form.category || options[0]?.name || '';

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (sending.current) return;

    const values = { ...form, category: selectedCategory };
    let payload = values;
    if (isEdit) {
      payload = {};
      FIELDS.forEach((field) => {
        if (values[field].trim() !== initial[field].trim()) payload[field] = values[field];
      });
      if (Object.keys(payload).length === 0) {
        navigate(cancelTo); // nada mudou
        return;
      }
    }

    sending.current = true;
    setError('');
    setStatus('saving');
    try {
      const id = await onSubmit(payload);
      if (!mounted.current) return;
      // O botão e a trava continuam até abrir o post (evita envio duplo)
      setStatus('done');
      timer.current = setTimeout(() => navigate(`/posts/${id}`), SUCCESS_DELAY_MS);
    } catch (err) {
      sending.current = false;
      if (!mounted.current) return;
      setError(
        err.response?.data?.error || (isEdit ? 'Erro ao salvar o post.' : 'Erro ao publicar post.'),
      );
      setStatus('idle');
    }
  }

  const buttonLabel = { idle: submitLabel, saving: busyLabel, done: 'Abrindo o post...' }[status];
  const showPreview = Boolean(form.image_url) && failedPreview !== form.image_url;

  return (
    <>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {status === 'done' && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className="form-group">
          <label htmlFor="post-title">Título *</label>
          <input
            id="post-title"
            type="text"
            name="title"
            placeholder="Ex: Brasil vence a Copa do Mundo!"
            value={form.title}
            onChange={handleChange}
            required
            maxLength={255}
          />
        </div>

        <div className="form-group">
          <label htmlFor="post-category">Categoria</label>
          <select
            id="post-category"
            name="category"
            value={selectedCategory}
            onChange={handleChange}
            disabled={options.length === 0}
            aria-describedby={categoriesError ? 'post-category-hint' : undefined}
          >
            {options.length === 0 && <option value="">Carregando...</option>}
            {options.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          {categoriesError && (
            <small id="post-category-hint" className={styles.hint}>
              {isEdit
                ? 'Não foi possível carregar a lista de categorias agora.'
                : 'Não foi possível carregar as categorias. O post será publicado em "Geral".'}
            </small>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="post-image">URL da Imagem (opcional)</label>
          <input
            id="post-image"
            type="url"
            name="image_url"
            placeholder="https://exemplo.com/imagem.jpg"
            value={form.image_url}
            onChange={handleChange}
            maxLength={500}
          />
        </div>

        {showPreview && (
          <img
            src={form.image_url}
            alt="Prévia da imagem"
            className={styles.preview}
            onError={() => setFailedPreview(form.image_url)}
          />
        )}

        <div className="form-group">
          <label htmlFor="post-content">Conteúdo *</label>
          <textarea
            id="post-content"
            name="content"
            placeholder="Escreva o conteúdo do post aqui..."
            value={form.content}
            onChange={handleChange}
            required
            className={styles.content}
          />
        </div>

        <div>
          <div className={styles.actions}>
            <Link to={cancelTo} className="btn btn-outline">
              Cancelar
            </Link>
            <button
              type="submit"
              className={`btn btn-primary ${styles.submit}`}
              disabled={status !== 'idle'}
            >
              {buttonLabel}
            </button>
          </div>
          <SlowNotice active={status === 'saving'} />
        </div>
      </form>
    </>
  );
}
