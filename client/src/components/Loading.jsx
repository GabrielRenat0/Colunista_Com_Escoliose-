import React from 'react';
import SlowNotice from './SlowNotice';
import styles from './Loading.module.css';

export default function Loading({ label = 'Carregando...' }) {
  return (
    <div className={styles.loading}>
      <span className={styles.spinner} aria-hidden="true" />
      <p role="status">{label}</p>
      <SlowNotice active />
    </div>
  );
}
