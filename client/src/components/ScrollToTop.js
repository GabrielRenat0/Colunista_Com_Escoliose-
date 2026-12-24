import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// Ao abrir outra página (ou outro filtro ou página da Home), volta ao topo.
// No voltar e avançar do navegador, quem decide a posição é o navegador.
export default function ScrollToTop() {
  const { pathname, search } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType !== 'POP') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, search, navigationType]);

  return null;
}
