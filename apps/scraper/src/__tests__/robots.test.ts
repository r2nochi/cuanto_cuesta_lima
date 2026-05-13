import { describe, expect, it } from 'vitest';
import { parseAllows } from '../lib/robots';

const UA = 'CuantoCuestaBot/1.0 (+https://cuantocuesta.pe/bot)';

describe('parseAllows', () => {
  it('permite si robots.txt está vacío', () => {
    expect(parseAllows('', UA, '/')).toBe(true);
  });

  it('respeta Disallow: / para User-agent: *', () => {
    const txt = 'User-agent: *\nDisallow: /';
    expect(parseAllows(txt, UA, '/')).toBe(false);
  });

  it('permite cuando Disallow no aplica al path', () => {
    const txt = 'User-agent: *\nDisallow: /admin';
    expect(parseAllows(txt, UA, '/')).toBe(true);
    expect(parseAllows(txt, UA, '/productos')).toBe(true);
  });

  it('bloquea path específico bajo Disallow', () => {
    const txt = 'User-agent: *\nDisallow: /admin';
    expect(parseAllows(txt, UA, '/admin/users')).toBe(false);
  });

  it('Allow más específico gana sobre Disallow', () => {
    const txt = ['User-agent: *', 'Disallow: /admin', 'Allow: /admin/public'].join('\n');
    expect(parseAllows(txt, UA, '/admin/public/x')).toBe(true);
    expect(parseAllows(txt, UA, '/admin/private')).toBe(false);
  });

  it('matchea UA específico cuando contiene el nombre del bot', () => {
    const txt = 'User-agent: CuantoCuestaBot\nDisallow: /\n';
    expect(parseAllows(txt, UA, '/')).toBe(false);
  });

  it('ignora comentarios', () => {
    const txt = ['# comentario', 'User-agent: *', '# otro comentario', 'Disallow: /priv'].join(
      '\n',
    );
    expect(parseAllows(txt, UA, '/priv/page')).toBe(false);
    expect(parseAllows(txt, UA, '/public')).toBe(true);
  });
});
