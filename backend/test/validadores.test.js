const test = require('node:test');
const assert = require('node:assert');
const { validationResult } = require('express-validator');
const { validarRegistro, validarInicioSesion } = require('../src/middlewares/autenticacion.validator');

async function ejecutar(validadores, body) {
  const req = { body };
  for (const validador of validadores) {
    await validador.run(req);
  }
  return validationResult(req).array().map(e => e.msg);
}

test('el registro de una persona válida no produce errores', async () => {
  const errores = await ejecutar(validarRegistro, {
    nombre: 'Ana', email: 'ana@example.com', password: '12345678',
    confirmPassword: '12345678', tipoUsuario: 'persona',
  });
  assert.deepStrictEqual(errores, []);
});

test('el registro exige contraseñas que coincidan', async () => {
  const errores = await ejecutar(validarRegistro, {
    nombre: 'Ana', email: 'ana@example.com', password: '12345678',
    confirmPassword: '87654321', tipoUsuario: 'persona',
  });
  assert.ok(errores.includes('Las contraseñas no coinciden'));
});

test('un refugio debe marcar su ubicación en el mapa', async () => {
  const errores = await ejecutar(validarRegistro, {
    nombre: 'Refugio Sur', email: 'refugio@example.com', password: '12345678',
    confirmPassword: '12345678', tipoUsuario: 'refugio',
  });
  assert.ok(errores.includes('Debes marcar la ubicación en el mapa'));
});

test('el inicio de sesión rechaza un correo inválido', async () => {
  const errores = await ejecutar(validarInicioSesion, { email: 'no-es-correo', password: 'x' });
  assert.ok(errores.includes('Email inválido'));
});
