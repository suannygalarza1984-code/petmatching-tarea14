// RC-001: regla que condiciona el registro de mascotas y las publicaciones
// a que la organización esté verificada por un administrador.

const TIPOS_ORGANIZACION = ['refugio', 'veterinaria'];

const MENSAJE_NO_VERIFICADA =
  'Tu organización aún no está verificada. Un administrador debe validarla antes de que puedas registrar mascotas o publicar.';

/*
 * Evalúa si un usuario puede registrar mascotas o publicar.
 * Recibe el estado del usuario: { tipo_usuario, tiene_lugar_verificado }.
 * Devuelve { permitido: boolean, motivo?: string }.
 */
function evaluarVerificacion(estado) {
  if (!estado) {
    return { permitido: false, motivo: 'Usuario no encontrado' };
  }
  if (!TIPOS_ORGANIZACION.includes(estado.tipo_usuario)) {
    return { permitido: true };
  }
  if (estado.tiene_lugar_verificado === true) {
    return { permitido: true };
  }
  return { permitido: false, motivo: MENSAJE_NO_VERIFICADA };
}

/*
 * Lanza un error con el formato que ya usan los servicios del backend
 * cuando el usuario no cumple la regla de verificación.
 */
function exigirVerificacion(estado) {
  const resultado = evaluarVerificacion(estado);
  if (!resultado.permitido) {
    throw { status: 403, message: resultado.motivo };
  }
}

module.exports = {
  TIPOS_ORGANIZACION,
  MENSAJE_NO_VERIFICADA,
  evaluarVerificacion,
  exigirVerificacion,
};
