import React, { useEffect, useState } from 'react';
import styles from './SlowNotice.module.css';

const DELAY_MS = 3000;

// No plano gratuito, o Render desliga o servidor depois de 15 min sem acesso,
// e a primeira resposta depois disso demora. Se a espera passar de 3 s, o
// aviso explica que o site não travou.
//   active: true enquanto a requisição está em andamento.
export default function SlowNotice({ active }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    setSlow(false);
    if (!active) return undefined;
    const timer = setTimeout(() => setSlow(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [active]);

  // O elemento fica sempre na página, para o leitor de tela anunciar o texto
  // quando ele aparecer.
  return (
    <p className={active && slow ? styles.notice : styles.empty} role="status">
      {active && slow
        ? 'Acordando o servidor… Depois de um tempo sem visitas, a primeira resposta pode levar até 1 minuto.'
        : null}
    </p>
  );
}
