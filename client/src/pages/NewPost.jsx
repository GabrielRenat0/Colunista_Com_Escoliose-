import React from 'react';
import PostForm from '../components/PostForm';
import { postsService } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import styles from './PostFormPage.module.css';

export default function NewPost() {
  usePageTitle('Novo post');

  async function createPost(values) {
    const { data } = await postsService.create(values);
    return data.id;
  }

  return (
    <div className={`container ${styles.page}`}>
      <h1 className={styles.title}>✏️ Novo Post</h1>
      <p className={styles.sub}>Compartilhe uma notícia esportiva com a comunidade</p>

      <PostForm
        onSubmit={createPost}
        submitLabel="🚀 Publicar"
        busyLabel="Publicando..."
        successMessage="Post publicado com sucesso!"
        cancelTo="/"
      />
    </div>
  );
}
