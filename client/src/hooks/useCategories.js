import { useEffect, useState } from 'react';
import { categoriesService } from '../services/api';

// As categorias vêm da API (tabela categories do banco). A lista é buscada
// uma vez e reaproveitada pelas telas; se a busca falhar, a próxima tela
// tenta de novo.
let request = null;

function loadCategories() {
  if (!request) {
    request = categoriesService
      .getAll()
      .then(({ data }) => data)
      .catch((err) => {
        request = null;
        throw err;
      });
  }
  return request;
}

// categories: null enquanto carrega; depois, [{ id, name, slug }].
export default function useCategories() {
  const [state, setState] = useState({ categories: null, error: false });

  useEffect(() => {
    let active = true;
    loadCategories()
      .then((categories) => {
        if (active) setState({ categories, error: false });
      })
      .catch(() => {
        if (active) setState({ categories: null, error: true });
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
