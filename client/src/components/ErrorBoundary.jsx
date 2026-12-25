import React from 'react';
import styles from './ErrorBoundary.module.css';

// Um erro inesperado numa tela mostra esta mensagem em vez da página em branco.
//   resetKey: quando muda (por exemplo, ao trocar de página), tenta mostrar
//   o conteúdo de novo.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;

    // Links comuns (<a>), não do React Router: depois de um erro, recarregar
    // a página por inteiro é o mais seguro.
    return (
      <div className={`container ${styles.box}`} role="alert">
        <p className={styles.icon} aria-hidden="true">
          ⚠️
        </p>
        <h1 className={styles.title}>Algo deu errado</h1>
        <p className={styles.text}>
          Esta tela encontrou um erro inesperado. Recarregar a página costuma resolver.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Recarregar a página
          </button>
          <a href="/" className="btn btn-outline">
            Ir para a Home
          </a>
        </div>
      </div>
    );
  }
}
