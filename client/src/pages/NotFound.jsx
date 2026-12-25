import { Link } from 'react-router';
import usePageTitle from '../hooks/usePageTitle';
import styles from './NotFound.module.css';

// Página 404. Também é usada quando um post não existe.
export default function NotFound({
  title = 'Página não encontrada',
  message = 'O endereço pode estar errado, ou a página não existe mais.',
}) {
  usePageTitle(title);

  return (
    <div className={`container ${styles.page}`}>
      <p className={styles.code} aria-hidden="true">
        404
      </p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>{message}</p>
      <Link to="/" className="btn btn-primary">
        ← Voltar para a Home
      </Link>
    </div>
  );
}
