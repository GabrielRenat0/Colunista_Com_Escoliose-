import { describe, it, expect } from 'vitest';
import { redirectTarget } from './redirect';

describe('redirectTarget', () => {
  it('volta para a página de origem, com a busca e a âncora', () => {
    const location = {
      state: { from: { pathname: '/posts/3/edit', search: '?x=1', hash: '#topo' } },
    };
    expect(redirectTarget(location)).toBe('/posts/3/edit?x=1#topo');
  });

  it('sem origem, vai para a Home', () => {
    expect(redirectTarget({ state: null })).toBe('/');
    expect(redirectTarget({})).toBe('/');
  });
});
