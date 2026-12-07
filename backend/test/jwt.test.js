const test = require('node:test');
const assert = require('node:assert');

process.env.JWT_SECRET = 'clave-solo-para-pruebas';
const { generarToken, verificarToken } = require('../src/jwt/jwt');

test('un token generado se puede verificar y conserva los datos', () => {
  const token = generarToken({ id: 7, tipoUsuario: 'refugio' });
  const datos = verificarToken(token);
  assert.strictEqual(datos.id, 7);
  assert.strictEqual(datos.tipoUsuario, 'refugio');
});

test('un token alterado se rechaza', () => {
  const token = generarToken({ id: 7 });
  const alterado = token.slice(0, -2) + 'xx';
  assert.throws(() => verificarToken(alterado));
});
