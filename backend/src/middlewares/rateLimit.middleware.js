const rateLimit = require('express-rate-limit');

// Limita intentos de login/registro/recuperación para mitigar fuerza bruta
// y abuso de creación de cuentas o envío masivo de correos.
const limitadorAutenticacion = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10,                  // 10 intentos por IP en la ventana
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Demasiados intentos. Intenta de nuevo en unos minutos.',
  },
});

// Límite más estricto para envío de códigos/links (verificación, recuperación),
// porque cada intento dispara un correo real.
const limitadorEnvioCorreo = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Demasiadas solicitudes de correo. Intenta de nuevo más tarde.',
  },
});

// Límite general para toda la API, más permisivo.
const limitadorGeneral = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { limitadorAutenticacion, limitadorEnvioCorreo, limitadorGeneral };
