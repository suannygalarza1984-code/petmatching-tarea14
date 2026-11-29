
const { Router } = require('express');
const ControladorAutenticacion = require('../controllers/autenticacion.controller');
const {
  validarInicioSesion,
  validarRegistro,
  validarReenviarLinkVerificacion,
  validarSolicitarRecuperacion,
  validarRestablecerContrasena
} = require('../middlewares/autenticacion.validator');
const validar = require('../middlewares/validate.middleware');
const { limitadorEnvioCorreo } = require('../middlewares/rateLimit.middleware');

const enrutador = Router();

// Ruta para iniciar sesión.
// El bloqueo por demasiados intentos ahora es por CUENTA (5 contraseñas
// incorrectas seguidas para ese correo puntual, ver autenticacion.service.js),
// no un límite por IP que afectaba a cualquier cuenta desde el mismo lugar.
enrutador.post('/iniciar-sesion',validarInicioSesion,validar,ControladorAutenticacion.iniciarSesion);
enrutador.post('/login',validarInicioSesion,validar,ControladorAutenticacion.iniciarSesion);

// Ruta para registrar un nuevo usuario.
enrutador.post('/registrar', validarRegistro,validar,ControladorAutenticacion.registrar);
enrutador.post('/register', validarRegistro,validar,ControladorAutenticacion.registrar);

// Verificación de correo por link (el usuario da clic en el correo y llega aquí).
// GET: por si se quisiera verificar directo desde el link sin pasar por el
// frontend. POST: es el que realmente usa el frontend (ver
// verificarCorreo.component.ts), que llega a esta pantalla vía el link y desde
// ahí llama a la API con el email/token que trae en los queryParams.
enrutador.get('/verificar-correo', ControladorAutenticacion.verificarPorToken);
enrutador.post('/verificar-correo', ControladorAutenticacion.verificarPorToken);
enrutador.post('/reenviar-verificacion', limitadorEnvioCorreo, validarReenviarLinkVerificacion, validar, ControladorAutenticacion.reenviarLinkVerificacion);

// Recuperación de contraseña (se mantiene por código, no por link, por seguridad).
enrutador.post('/olvide-contrasena', limitadorEnvioCorreo, validarSolicitarRecuperacion, validar, ControladorAutenticacion.solicitarRecuperacion);
enrutador.post('/restablecer-contrasena', validarRestablecerContrasena, validar, ControladorAutenticacion.restablecerContrasena);

module.exports = enrutador;

