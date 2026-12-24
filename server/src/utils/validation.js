// Limites alinhados com as colunas do banco (ver server/migrations).
// Validar aqui evita que um valor grande demais vire erro 500 do Postgres.
const LIMITS = {
  name: 100,            // users.name     VARCHAR(100)
  email: 150,           // users.email    VARCHAR(150)
  title: 255,           // posts.title    VARCHAR(255)
  category: 100,        // posts.category VARCHAR(100)
  imageUrl: 500,        // posts.image_url VARCHAR(500)
  passwordMin: 8,
  passwordMaxBytes: 72, // o bcrypt ignora tudo depois de 72 bytes
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Retorna a mensagem de erro, ou null se o valor for válido.

function nameError(name) {
  if (name.length > LIMITS.name) return `Nome deve ter no máximo ${LIMITS.name} caracteres`;
  return null;
}

function emailError(email) {
  if (email.length > LIMITS.email || !EMAIL_PATTERN.test(email)) return 'E-mail inválido';
  return null;
}

function passwordError(password) {
  if (typeof password !== 'string' || password.length < LIMITS.passwordMin) {
    return `Senha deve ter no mínimo ${LIMITS.passwordMin} caracteres`;
  }
  if (Buffer.byteLength(password, 'utf8') > LIMITS.passwordMaxBytes) {
    return `Senha deve ter no máximo ${LIMITS.passwordMaxBytes} caracteres`;
  }
  return null;
}

// Só aceita endereços http(s), para não salvar coisas como "javascript:..." no post.
function imageUrlError(url) {
  if (url === null) return null;
  const message = `URL da imagem inválida (use http:// ou https://, até ${LIMITS.imageUrl} caracteres)`;
  if (typeof url !== 'string' || url.length > LIMITS.imageUrl) return message;
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:' ? null : message;
  } catch {
    return message;
  }
}

function titleError(title) {
  if (title.length > LIMITS.title) return `Título deve ter no máximo ${LIMITS.title} caracteres`;
  return null;
}

// Só confere o formato. Se a categoria existe, quem confere é o banco
// (chave estrangeira para a tabela categories).
function categoryError(category) {
  if (typeof category !== 'string' || !category || category.length > LIMITS.category) {
    return 'Categoria inválida';
  }
  return null;
}

module.exports = {
  LIMITS, nameError, emailError, passwordError, imageUrlError, titleError, categoryError,
};
