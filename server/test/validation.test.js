const {
  nameError,
  emailError,
  passwordError,
  imageUrlError,
  titleError,
  categoryError,
} = require('../src/utils/validation');

describe('validação', () => {
  it('e-mail', () => {
    expect(emailError('ana@teste.dev')).toBeNull();
    expect(emailError('ana@teste')).toBe('E-mail inválido');
    expect(emailError('ana @teste.dev')).toBe('E-mail inválido');
    // Até 150 caracteres (o tamanho da coluna).
    expect(emailError(`${'a'.repeat(140)}@teste.dev`)).toBeNull();
    expect(emailError(`${'a'.repeat(141)}@teste.dev`)).toBe('E-mail inválido');
  });

  it('senha: de 8 caracteres a 72 bytes', () => {
    expect(passwordError('12345678')).toBeNull();
    expect(passwordError('1234567')).toMatch(/mínimo 8/);
    expect(passwordError(undefined)).toMatch(/mínimo 8/);
    expect(passwordError('a'.repeat(72))).toBeNull();
    // "é" ocupa 2 bytes: 37 deles passam de 72 bytes.
    expect(passwordError('é'.repeat(37))).toMatch(/máximo 72/);
  });

  it('URL da imagem: só http e https', () => {
    expect(imageUrlError(null)).toBeNull();
    expect(imageUrlError('https://exemplo.com/a.png')).toBeNull();
    expect(imageUrlError('http://exemplo.com/a.png')).toBeNull();
    for (const url of [
      'javascript:alert(1)',
      'data:image/png;base64,AAAA',
      'exemplo.com/a.png',
      123,
    ]) {
      expect(imageUrlError(url)).toMatch(/^URL da imagem inválida/);
    }
    expect(imageUrlError(`https://exemplo.com/${'a'.repeat(500)}`)).toMatch(
      /^URL da imagem inválida/,
    );
  });

  it('nome, título e categoria respeitam o tamanho das colunas', () => {
    expect(nameError('a'.repeat(100))).toBeNull();
    expect(nameError('a'.repeat(101))).toMatch(/máximo 100/);
    expect(titleError('a'.repeat(255))).toBeNull();
    expect(titleError('a'.repeat(256))).toMatch(/máximo 255/);
    expect(categoryError('MMA')).toBeNull();
    expect(categoryError('')).toBe('Categoria inválida');
    expect(categoryError(5)).toBe('Categoria inválida');
    expect(categoryError('a'.repeat(101))).toBe('Categoria inválida');
  });
});
