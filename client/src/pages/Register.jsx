import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import SlowNotice from '../components/SlowNotice';
import usePageTitle from '../hooks/usePageTitle';
import { redirectTarget } from '../utils/redirect';
import styles from './Auth.module.css';

export default function Register() {
  usePageTitle('Cadastro');
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      return setError('As senhas não coincidem.');
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate(redirectTarget(location), { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao cadastrar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <h1 className={styles.title}>⚡ Cadastro</h1>
        <p className={styles.sub}>Crie sua conta no Colunista com Escoliose</p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="form-group">
            <label htmlFor="register-name">Nome</label>
            <input
              id="register-name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Seu nome"
              value={form.name}
              onChange={handleChange}
              required
              maxLength={100}
            />
          </div>
          <div className="form-group">
            <label htmlFor="register-email">E-mail</label>
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="seu@email.com"
              value={form.email}
              onChange={handleChange}
              required
              maxLength={150}
            />
          </div>
          <div className="form-group">
            <label htmlFor="register-password">Senha</label>
            <input
              id="register-password"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={form.password}
              onChange={handleChange}
              required
              minLength={8}
              maxLength={72}
            />
          </div>
          <div className="form-group">
            <label htmlFor="register-confirm">Confirmar Senha</label>
            <input
              id="register-confirm"
              type="password"
              name="confirm"
              autoComplete="new-password"
              placeholder="••••••••"
              value={form.confirm}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <button type="submit" className={`btn btn-primary ${styles.submit}`} disabled={loading}>
              {loading ? 'Cadastrando...' : 'Criar conta'}
            </button>
            <SlowNotice active={loading} />
          </div>
        </form>

        <p className={styles.footer}>
          Já tem conta?{' '}
          <Link to="/login" state={location.state}>
            Entre aqui
          </Link>
        </p>
      </div>
    </div>
  );
}
