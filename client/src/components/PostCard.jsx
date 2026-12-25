import { useState } from 'react';
import { Link } from 'react-router';
import styles from './PostCard.module.css';

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function PostCard({ post }) {
  // Endereço da imagem que falhou ao carregar. Se o post trocar de imagem,
  // a nova é tentada.
  const [failedImage, setFailedImage] = useState(null);
  const showImage = Boolean(post.image_url) && failedImage !== post.image_url;

  // A listagem manda só o começo do texto (excerpt). O content fica como
  // reserva para uma API antiga, que ainda manda o texto inteiro.
  const text = post.excerpt ?? post.content ?? '';

  // O link do título cobre o card inteiro (ver .titleLink::after no CSS),
  // então o card todo é clicável e o teclado passa por um link só.
  return (
    <article className={styles.card}>
      {showImage && (
        <div className={styles.media}>
          <img
            src={post.image_url}
            alt=""
            loading="lazy"
            decoding="async"
            className={styles.img}
            onError={() => setFailedImage(post.image_url)}
          />
        </div>
      )}
      <div className={styles.body}>
        <div className={styles.meta}>
          <span className="tag">{post.category}</span>
          <time className={styles.date} dateTime={post.created_at}>
            {formatDate(post.created_at)}
          </time>
        </div>
        <h2 className={styles.title}>
          <Link to={`/posts/${post.id}`} className={styles.titleLink}>
            {post.title}
          </Link>
        </h2>
        <p className={styles.excerpt}>{text.length > 160 ? text.slice(0, 160) + '...' : text}</p>
        <div className={styles.footer}>
          <span className={styles.author}>por {post.author_name}</span>
          <span className={styles.readMore} aria-hidden="true">
            Ler mais →
          </span>
        </div>
      </div>
    </article>
  );
}
