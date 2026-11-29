
const jwt = require('jsonwebtoken');

/*
 * Genera un token JWT utilizando la información recibida del usuario
 */
const generarToken = (datos) => {
  return jwt.sign(datos, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

//Verifica que un token JWT sea válido utilizando la clave secreta
const verificarToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

// Exporta las funciones para que puedan ser utilizadas en otros módulos.
module.exports = {
  generarToken,
  verificarToken
};

