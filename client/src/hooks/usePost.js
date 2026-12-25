import { useCallback, useEffect, useState } from 'react';
import { postsService } from '../services/api';

// Busca um post pelo id.
//   status: 'loading' | 'ok' | 'notfound' (404) | 'error' (rede ou servidor)
//   retry(): busca de novo, para o botão "Tentar de novo".
export default function usePost(id) {
  const [state, setState] = useState({ status: 'loading', post: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true; // ignora a resposta de um id antigo
    setState({ status: 'loading', post: null });
    postsService
      .getById(id)
      .then(({ data }) => {
        if (active) setState({ status: 'ok', post: data });
      })
      .catch((err) => {
        if (!active) return;
        const status = err.response?.status === 404 ? 'notfound' : 'error';
        setState({ status, post: null });
      });
    return () => {
      active = false;
    };
  }, [id, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, retry };
}
