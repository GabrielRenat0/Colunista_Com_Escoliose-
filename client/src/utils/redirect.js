// Para onde ir depois do login ou do cadastro: a página protegida que mandou
// para o login (ver PrivateRoute no App.jsx) ou, sem ela, a Home.
export function redirectTarget(location) {
  const from = location.state?.from;
  return from ? `${from.pathname}${from.search || ''}${from.hash || ''}` : '/';
}
