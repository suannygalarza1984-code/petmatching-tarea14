const test = require('node:test');
const assert = require('node:assert');
const { obtenerOrigenesPermitidos } = require('../src/config/origenes.config');

test('incluye el origen local por defecto cuando no hay FRONTEND_URL', () => {
  delete process.env.FRONTEND_URL;
  const origenes = obtenerOrigenesPermitidos();
  assert.ok(origenes.includes('http://localhost:4200'));
});

test('separa por comas los orígenes de FRONTEND_URL y limpia espacios', () => {
  process.env.FRONTEND_URL = 'https://uno.example.com, https://dos.example.com';
  const origenes = obtenerOrigenesPermitidos();
  assert.ok(origenes.includes('https://uno.example.com'));
  assert.ok(origenes.includes('https://dos.example.com'));
  delete process.env.FRONTEND_URL;
});

test('siempre permite los orígenes de la aplicación móvil', () => {
  const origenes = obtenerOrigenesPermitidos();
  assert.ok(origenes.includes('capacitor://localhost'));
  assert.ok(origenes.includes('http://localhost'));
});
