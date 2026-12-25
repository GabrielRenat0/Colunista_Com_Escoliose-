import { useEffect } from 'react';

const SITE_NAME = 'Colunista com Escoliose';
// Igual à meta description do client/index.html
const SITE_DESCRIPTION = 'Colunista com Escoliose - As melhores notícias do mundo esportivo';

// Título da aba e meta description de cada página. Sem título, fica só o
// nome do site.
export default function usePageTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', description || SITE_DESCRIPTION);
  }, [title, description]);
}
