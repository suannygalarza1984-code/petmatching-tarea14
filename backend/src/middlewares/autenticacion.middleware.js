const { verificarToken } = require('../jwt/jwt');
const conexionBaseDatos = require('../data/db');

/*
 * Middleware encargado de autenticar las peticiones mediante un token JWT.
 * Verifica que el token exista, sea válido y que la cuenta del usuario
 * asociado no se encuentre bloqueada antes de permitir el acceso.
 */
const verificarAutenticacion = async (req, res, next) => {
  // Obtiene el encabezado de autorización enviado en la petición.
  const encabezadoAutorizacion = req.headers['authorization'];

  // Comprueba que exista el encabezado y que utilice el esquema Bearer.
  if (
    !encabezadoAutorizacion ||
    !encabezadoAutorizacion.startsWith('Bearer ')
  ) {
    return res.status(401).json({
      mensaje: 'Token no proporcionado'
    });
  }

  // Extrae el token del encabezado de autorización.
  const token = encabezadoAutorizacion.split(' ')[1];

  let datosDecodificados;

  // Verifica la validez del token y obtiene la información almacenada en él.
  try {
    datosDecodificados = verificarToken(token);
  } catch {
    return res.status(401).json({
      mensaje: 'Token inválido o expirado'
    });
  }

  /*
   * Consulta el estado actual de la cuenta en la base de datos.
   * Esta comprobación se realiza en cada petición para impedir el acceso
   * inmediato de usuarios cuya cuenta haya sido bloqueada.
   */
  try {
    const { rows: filas } = await conexionBaseDatos.query(
      'SELECT estado FROM usuarios WHERE id = $1',
      [datosDecodificados.id]
    );

    const usuario = filas[0];

    // Rechaza la petición si el usuario asociado al token ya no existe.
    if (!usuario) {
      return res.status(401).json({
        mensaje: 'Usuario no encontrado'
      });
    }

    // Impide el acceso cuando la cuenta del usuario se encuentra bloqueada.
    if (usuario.estado === 'bloqueado') {
      return res.status(403).json({
        mensaje: 'Tu cuenta ha sido bloqueada. Contacta al administrador.'
      });
    }
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      mensaje: 'Error al verificar la cuenta'
    });
  }

  // Almacena en la petición los datos del usuario obtenidos del token,
  // permitiendo que los siguientes middlewares y controladores los utilicen.
  req.user = datosDecodificados;

  // Continúa con el siguiente middleware o controlador de la ruta.
  next();
};

module.exports = verificarAutenticacion;

