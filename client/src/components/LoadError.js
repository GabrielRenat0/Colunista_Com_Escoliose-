import React from 'react';

// Mensagem de falha ao carregar, com o botão "Tentar de novo".
export default function LoadError({ message, onRetry }) {
  return (
    <div className="alert alert-error" role="alert">
      {message}{' '}
      {onRetry && (
        <button type="button" className="link-button" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}
