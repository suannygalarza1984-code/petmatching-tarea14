
// Middleware que verifica si el usuario autenticado posee el rol de administrador.
const verificarAdministrador = (req, res, next) => {
  // Comprueba que el usuario tenga asignado el tipo de usuario "admin".
  // Si no cumple esta condición, se rechaza el acceso al recurso solicitado.
  if (req.user?.tipoUsuario !== 'admin') {
    return res.status(403).json({
      mensaje: 'Acceso denegado: se requiere rol de administrador'
    });
  }
  // Continua con el siguiente middleware o controlador de la ruta.
  next();
};

module.exports = verificarAdministrador;

