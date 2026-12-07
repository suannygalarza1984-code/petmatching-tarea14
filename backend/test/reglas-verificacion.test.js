const test = require('node:test');
const assert = require('node:assert');
const {
  evaluarVerificacion,
  exigirVerificacion,
  MENSAJE_NO_VERIFICADA,
} = require('../src/utils/reglas-verificacion');

// CP-26: un refugio sin verificar no puede registrar mascotas ni publicar
test('CP-26 refugio sin verificar queda bloqueado', () => {
  const r = evaluarVerificacion({ tipo_usuario: 'refugio', tiene_lugar_verificado: false });
  assert.strictEqual(r.permitido, false);
  assert.strictEqual(r.motivo, MENSAJE_NO_VERIFICADA);
});

// CP-27: una veterinaria sin verificar no puede publicar
test('CP-27 veterinaria sin verificar queda bloqueada con error 403', () => {
  assert.throws(
    () => exigirVerificacion({ tipo_usuario: 'veterinaria', tiene_lugar_verificado: false }),
    (e) => e.status === 403 && e.message === MENSAJE_NO_VERIFICADA
  );
});

// CP-28: un refugio verificado puede hacer ambas cosas
test('CP-28 refugio y veterinaria verificados pueden operar', () => {
  assert.strictEqual(evaluarVerificacion({ tipo_usuario: 'refugio', tiene_lugar_verificado: true }).permitido, true);
  assert.strictEqual(evaluarVerificacion({ tipo_usuario: 'veterinaria', tiene_lugar_verificado: true }).permitido, true);
});

// CP-29: una persona adoptante o un administrador no se ven afectados
test('CP-29 persona y administrador no se ven afectados', () => {
  assert.strictEqual(evaluarVerificacion({ tipo_usuario: 'persona', tiene_lugar_verificado: false }).permitido, true);
  assert.strictEqual(evaluarVerificacion({ tipo_usuario: 'admin', tiene_lugar_verificado: false }).permitido, true);
});

test('un usuario inexistente no puede operar', () => {
  assert.strictEqual(evaluarVerificacion(null).permitido, false);
});
