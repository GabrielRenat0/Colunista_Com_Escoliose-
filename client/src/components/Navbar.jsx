import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import styles from './Navbar.module.css';

// A mesma largura do @media do Navbar.module.css
const MOBILE_QUERY = '(max-width: 640px)';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);

  // Fecha o menu a cada navegação, inclusive para a página atual
  useEffect(() => {
    setMenuOpen(false);
  }, [location.key]);

  // Com o menu aberto: fecha com Esc e quando a tela passa de 640 px
  useEffect(() => {
    if (!menuOpen) return undefined;

    const mobile = window.matchMedia(MOBILE_QUERY);
    function handleScreenChange(e) {
      if (!e.matches) setMenuOpen(false);
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }

    mobile.addEventListener('change', handleScreenChange);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      mobile.removeEventListener('change', handleScreenChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate('/');
  }

  const firstName = user?.name?.split(' ')[0] ?? '';

  return (
    <nav className={styles.nav} aria-label="Principal">
      <div className={`container ${styles.inner}`}>
        {/* Logo */}
        <Link to="/" className={styles.logo}>
          📰 <span>COLUNISTA</span>
          <span className={styles.logoAccent}> COM ESCOLIOSE</span>
        </Link>

        {/* Links do desktop (somem no mobile) */}
        <div className={styles.links}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? styles.linkActive : styles.link)}
          >
            Home
          </NavLink>
          {user ? (
            <>
              <Link to="/new-post" className={`btn btn-primary ${styles.smallBtn}`}>
                + Novo Post
              </Link>
              <span className={styles.userName}>Olá, {firstName}</span>
              <button
                type="button"
                onClick={handleLogout}
                className={`btn btn-outline ${styles.smallBtn}`}
              >
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={`btn btn-outline ${styles.smallBtn}`}>
                Entrar
              </Link>
              <Link to="/register" className={`btn btn-primary ${styles.smallBtn}`}>
                Cadastrar
              </Link>
            </>
          )}
        </div>

        {/* Botão do menu (só no mobile) */}
        <button
          ref={menuButton}
          type="button"
          className={styles.menuBtn}
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
        >
          <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
        </button>
      </div>

      {/* Menu mobile */}
      <div id="menu-mobile" className={styles.drawer} hidden={!menuOpen}>
        <Link to="/" className={styles.drawerLink}>
          Home
        </Link>
        {user ? (
          <>
            <Link to="/new-post" className={styles.drawerLink}>
              + Novo Post
            </Link>
            <span className={styles.drawerUser}>Olá, {user.name}</span>
            <button type="button" onClick={handleLogout} className={styles.drawerBtn}>
              Sair
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={styles.drawerLink}>
              Entrar
            </Link>
            <Link to="/register" className={`${styles.drawerLink} ${styles.drawerAccent}`}>
              Cadastrar
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
