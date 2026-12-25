import { AxiosError } from 'axios';
import api from '../services/api';

// Resposta que simula a API fora do ar (sem resposta nenhuma).
export const NETWORK_ERROR = Symbol('erro de rede');

// Troca a rede por `handler` nos testes. Os interceptors do api.js continuam
// valendo, como no site. Cada chamada vira { method, url, params, data,
// headers } e fica guardada em `calls`. O handler devolve [status, corpo] ou
// NETWORK_ERROR.
export function mockApi(handler) {
  const calls = [];
  api.defaults.adapter = async (config) => {
    const call = {
      method: config.method,
      url: config.url,
      params: config.params ?? {},
      data: config.data ? JSON.parse(config.data) : undefined,
      headers: config.headers,
    };
    calls.push(call);

    const result = await handler(call);
    if (result === NETWORK_ERROR) {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config, {});
    }
    if (!result) throw new Error(`Chamada não esperada no teste: ${call.method} ${call.url}`);

    const [status, data] = result;
    const response = { status, statusText: String(status), data, headers: {}, config, request: {} };
    if (status >= 200 && status < 300) return response;
    throw new AxiosError(
      `Request failed with status code ${status}`,
      status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      {},
      response,
    );
  };
  return calls;
}
