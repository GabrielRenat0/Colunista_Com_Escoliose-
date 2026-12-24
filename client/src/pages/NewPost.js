import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { postsService } from '../services/api';
import useCategories from '../hooks/useCategories';

// Se a API não devolver as categorias, ainda dá para publicar em "Geral".
const FALLBACK_CATEGORIES = [{ name: 'Geral', slug: 'geral' }];

export default function NewPost() {
  const navigate = useNavigate();
  const { categories, error: categoriesError } = useCategories();
  const options = categoriesError ? FALLBACK_CATEGORIES : (categories || []);

  // category vazio = a primeira da lista (Futebol), escolhida quando ela chegar.
  const [form, setForm] = useState({
    title: '', content: '', category: '', image_url: ''
  });
  const selectedCategory = form.category || options[0]?.name || '';
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await postsService.create({ ...form, category: selectedCategory });
      setSuccess('Post publicado com sucesso!');
      setTimeout(() => navigate(`/posts/${data.id}`), 1200);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao publicar post.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '4rem', maxWidth: '720px' }}>
      <h1 style={styles.title}>✏️ Novo Post</h1>
      <p style={styles.sub}>Compartilhe uma notícia esportiva com a comunidade</p>

      {error   && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} style={styles.form}>
        <div className="form-group">
          <label>Título *</label>
          <input
            type="text" name="title"
            placeholder="Ex: Brasil vence a Copa do Mundo!"
            value={form.title} onChange={handleChange} required maxLength={255}
          />
        </div>

        <div className="form-group">
          <label>Categoria</label>
          <select
            name="category" value={selectedCategory} onChange={handleChange}
            disabled={options.length === 0}
          >
            {options.length === 0 && <option value="">Carregando...</option>}
            {options.map(c => <option key={c.slug} value={c.name}>{c.name}</option>)}
          </select>
          {categoriesError && (
            <small style={styles.hint}>
              Não foi possível carregar as categorias. O post será publicado em "Geral".
            </small>
          )}
        </div>

        <div className="form-group">
          <label>URL da Imagem (opcional)</label>
          <input
            type="url" name="image_url"
            placeholder="https://exemplo.com/imagem.jpg"
            value={form.image_url} onChange={handleChange} maxLength={500}
          />
        </div>

        {form.image_url && (
          <img
            src={form.image_url} alt="Preview"
            style={styles.preview}
            onError={e => e.target.style.display = 'none'}
          />
        )}

        <div className="form-group">
          <label>Conteúdo *</label>
          <textarea
            name="content"
            placeholder="Escreva o conteúdo do post aqui..."
            value={form.content} onChange={handleChange}
            required style={{ minHeight: '220px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/')}
          >Cancelar</button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            {loading ? 'Publicando...' : '🚀 Publicar'}
          </button>
        </div>
      </form>
    </div>
  );
}

const styles = {
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: '2.5rem',
    letterSpacing: '0.03em',
    marginBottom: '0.4rem',
  },
  sub: { color: 'var(--muted)', marginBottom: '2rem' },
  hint: { color: 'var(--muted)', fontSize: '0.85rem', marginTop: '0.4rem', display: 'block' },
  form: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  preview: {
    width: '100%', height: '200px', objectFit: 'cover',
    borderRadius: '10px', border: '1px solid var(--border)',
  },
};
