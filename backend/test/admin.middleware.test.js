const test = require('node:test');
const assert = require('node:assert');
const verificarAdministrador = require('../src/middlewares/admin.middleware');

function respuestaFalsa() {
  return {
    codigo: null,
    cuerpo: null,
    status(c) { this.codigo = c; return this; },
    json(b) { this.cuerpo = b; return this; },
  };
}

test('rechaza con 403 a un usuario que no es administrador', () => {
  const res = respuestaFalsa();
  let siguio = false;
  verificarAdministrador({ user: { tipoUsuario: 'persona' } }, res, () => { siguio = true; });
  assert.strictEqual(res.codigo, 403);
  assert.strictEqual(siguio, false);
});

test('rechaza con 403 cuando no hay usuario autenticado', () => {
  const res = respuestaFalsa();
  verificarAdministrador({}, res, () => {});
  assert.strictEqual(res.codigo, 403);
});

test('deja pasar a un administrador', () => {
  const res = respuestaFalsa();
  let siguio = false;
  verificarAdministrador({ user: { tipoUsuario: 'admin' } }, res, () => { siguio = true; });
  assert.strictEqual(siguio, true);
  assert.strictEqual(res.codigo, null);
});
