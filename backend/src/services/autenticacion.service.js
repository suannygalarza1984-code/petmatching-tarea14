const bcrypt    = require('bcryptjs');
const { generarToken } = require('../jwt/jwt');
const ServicioCorreo   = require('./correo.service');
const ServicioLugar    = require('./lugar.service');
const RepositorioAutenticacion = require('../repositories/autenticacion.repository');
const RepositorioUsuario = require('../repositories/usuario.repository');

// Cuánto tiempo dura un código antes de vencer (recuperación de contraseña).
const MINUTOS_EXPIRACION_CODIGO = 15;
const calcularExpiracion = () => new Date(Date.now() + MINUTOS_EXPIRACION_CODIGO * 60 * 1000);

// El link de verificación de correo dura un poco más porque no requiere
// escribir nada, solo dar clic; el usuario puede tardar más en abrir el correo.
const MINUTOS_EXPIRACION_LINK_VERIFICACION = 30;
const calcularExpiracionVerificacion = () => new Date(Date.now() + MINUTOS_EXPIRACION_LINK_VERIFICACION * 60 * 1000);

// Arma el objeto de la subtabla con exactamente las claves que espera cada
// tipo de usuario, a partir de los datos que llegan del formulario de registro.
function armarDatosSubtabla(datos) {
  switch (datos.tipoUsuario) {
    case 'persona':
      return {
        nombres:          datos.nombre          || '',
        apellidos:        datos.apellidos       || '',
        fecha_nacimiento: datos.fechaNacimiento || null,
        telefono:         datos.telefono        || null,
        ciudad:           datos.ciudad          || null,
      };
    case 'refugio':
      return {
        nombre_refugio:   datos.nombre    || '',
        ruc:              datos.ruc       || null,
        telefono:         datos.telefono  || null,
        direccion_fisica: datos.direccion || null,
        ciudad:           datos.ciudad    || null,
      };
    case 'veterinaria':
      return {
        nombre_veterinaria: datos.nombre    || '',
        ruc:                datos.cedula    || null,
        telefono:           datos.telefono  || null,
        direccion:          datos.direccion || null,
        ciudad:             datos.ciudad    || null,
        servicios:          datos.servicios || null,
      };
    case 'admin':
      return {
        nombres:   datos.nombre    || '',
        apellidos: datos.apellidos || null,
        telefono:  datos.telefono  || null,
        ciudad:    datos.ciudad    || null,
        bio:       datos.bio       || null,
      };
    default:
      throw { status: 400, message: 'Tipo de usuario no válido' };
  }
}

const ServicioAutenticacion = {

  iniciarSesion: async ({ email, password, contrasena }) => {
    const clave = password ?? contrasena; // el frontend envía "password"
    const usuario = await RepositorioAutenticacion.buscarPorCorreo(email);

    if (!usuario) {
      // Si el correo pertenece a una cuenta que fue eliminada, avisamos
      // con un código específico para que el frontend mande a la persona
      // a la pantalla de "esta cuenta fue eliminada", en vez del genérico
      // "credenciales incorrectas".
      if (await RepositorioUsuario.correoFueEliminado(email)) {
        throw { status: 410, codigo: 'CUENTA_ELIMINADA', message: 'La cuenta vinculada a este correo fue eliminada.' };
      }
      throw { status: 401, message: 'Credenciales incorrectas' };
    }

    // Si esta cuenta puntual está bloqueada por demasiados intentos
    // fallidos, no llegamos ni a comparar la contraseña.
    if (usuario.bloqueado_hasta && new Date(usuario.bloqueado_hasta) > new Date()) {
      throw {
        status: 429,
        codigo: 'DEMASIADOS_INTENTOS',
        message: 'Demasiados intentos fallidos con esta cuenta. Intenta de nuevo en unos minutos.',
      };
    }

    const valido = await bcrypt.compare(clave || '', usuario.contrasena);
    if (!valido) {
      await RepositorioAutenticacion.registrarIntentoFallido(usuario.id);
      throw { status: 401, message: 'Credenciales incorrectas' };
    }

    // Login correcto: se resetea el contador de intentos fallidos de esta cuenta.
    await RepositorioAutenticacion.resetearIntentosFallidos(usuario.id);

    if (usuario.estado === 'bloqueado') {
      throw { status: 403, message: 'Tu cuenta ha sido bloqueada. Contacta al administrador.' };
    }

    if (!usuario.email_verificado) {
      throw {
        status: 403,
        codigo: 'EMAIL_NO_VERIFICADO',
        message: 'Debes verificar tu correo antes de iniciar sesión.',
      };
    }

    const token   = generarToken({ id: usuario.id, tipoUsuario: usuario.tipo_usuario });
    const perfil = await RepositorioAutenticacion.obtenerPerfilInicioSesion(usuario.id);

    return {
      token,
      usuario: {
        id:          usuario.id,
        email:       usuario.email,
        tipoUsuario: usuario.tipo_usuario,
        creadoEn:    usuario.creado_en ?? null,
        nombre:      perfil?.nombre      ?? null,
        fotoPerfil:  perfil?.foto_perfil ?? null,
        bio:         perfil?.bio         ?? null,
      },
    };
  },

  registrar: async (datos) => {
    // El registro público no permite crear cuentas de administrador.
    if (datos.tipoUsuario === 'admin') {
      throw { status: 403, message: 'No puedes registrarte como administrador' };
    }

    const clave = datos.password ?? datos.contrasena;
    const hash  = await bcrypt.hash(clave, 10);
    const datosSubtabla = armarDatosSubtabla(datos);

    const existenteMismo = await RepositorioAutenticacion.buscarPorCorreo(datos.email);
    if (existenteMismo) throw { status: 409, message: 'El email ya está registrado' };

    if (await RepositorioUsuario.correoFueEliminado(datos.email)) {
      throw { status: 410, codigo: 'CUENTA_ELIMINADA', message: 'Este correo perteneció a una cuenta eliminada y ya no se puede usar para registrarse.' };
    }

    // Usuario + subtabla en una sola transacción (antes: procedimiento SQL,
    // ahora: transacción explícita en el repository — mismo resultado atómico).
    const nuevoUsuario = await RepositorioAutenticacion.registrarUsuarioConSubtabla({
      email: datos.email,
      contrasenaHash: hash,
      tipoUsuario: datos.tipoUsuario,
      datosSubtabla,
    });

    // Punto en el mapa para refugios/veterinarias (pendiente de validación por un admin).
    if (datos.tipoUsuario === 'refugio') {
      await ServicioLugar.crearLugar(nuevoUsuario.id, {
        nombre:      datos.nombre    || '',
        descripcion: null,
        tipo:        'refugio',
        latitud:     datos.latitud   || null,
        longitud:    datos.longitud  || null,
        direccion:   datos.direccion || null,
        telefono:    datos.telefono  || null,
        email:       datos.email     || null,
        sitio_web:   null,
      });
    } else if (datos.tipoUsuario === 'veterinaria') {
      await ServicioLugar.crearLugar(nuevoUsuario.id, {
        nombre:      datos.nombre      || '',
        descripcion: datos.servicios   || null,
        tipo:        'veterinaria',
        latitud:     datos.latitud     || null,
        longitud:    datos.longitud    || null,
        direccion:   datos.direccion   || null,
        telefono:    datos.telefono    || null,
        email:       datos.email       || null,
        sitio_web:   null,
      });
    }

    // En vez de dejarlo con la sesión iniciada, mandamos un link de
    // verificación por correo; el usuario da clic y queda verificado.
    const tokenVerificacion = ServicioCorreo.generarTokenVerificacion();
    await RepositorioAutenticacion.guardarCodigoVerificacion(nuevoUsuario.id, tokenVerificacion, calcularExpiracionVerificacion());
    await ServicioCorreo.enviarLinkVerificacion(nuevoUsuario.email, tokenVerificacion);

    return {
      requiereVerificacion: true,
      email: nuevoUsuario.email,
      mensaje: 'Te enviamos un link de verificación a tu correo.',
    };
  },

  // ── Verificación de correo (por link) ────────────────────────────
  verificarPorToken: async ({ email, token }) => {
    const usuario = await RepositorioAutenticacion.buscarPorCorreo(email);
    if (!usuario) throw { status: 404, message: 'No encontramos una cuenta con ese correo.' };

    if (usuario.email_verificado) {
      throw { status: 400, message: 'Este correo ya fue verificado. Puedes iniciar sesión.' };
    }

    if (!usuario.codigo_verificacion || !token || usuario.codigo_verificacion !== String(token)) {
      throw { status: 400, message: 'El link de verificación no es válido.' };
    }

    if (!usuario.codigo_verificacion_expira || new Date() > new Date(usuario.codigo_verificacion_expira)) {
      throw { status: 400, message: 'El link venció. Solicita uno nuevo.' };
    }

    await RepositorioAutenticacion.marcarCorreoVerificado(usuario.id);

    const jwtToken = generarToken({ id: usuario.id, tipoUsuario: usuario.tipo_usuario });
    const perfil = await RepositorioAutenticacion.obtenerPerfilInicioSesion(usuario.id);

    return {
      token: jwtToken,
      usuario: {
        id:          usuario.id,
        email:       usuario.email,
        tipoUsuario: usuario.tipo_usuario,
        creadoEn:    usuario.creado_en ?? null,
        nombre:      perfil?.nombre      ?? null,
        fotoPerfil:  perfil?.foto_perfil ?? null,
        bio:         perfil?.bio         ?? null,
      },
    };
  },

  reenviarLinkVerificacion: async ({ email }) => {
    const usuario = await RepositorioAutenticacion.buscarPorCorreo(email);
    // No revelamos si el correo existe o no, para no filtrar información.
    if (!usuario || usuario.email_verificado) {
      return { mensaje: 'Si el correo existe y no está verificado, te enviamos un nuevo link.' };
    }

    const tokenVerificacion = ServicioCorreo.generarTokenVerificacion();
    await RepositorioAutenticacion.guardarCodigoVerificacion(usuario.id, tokenVerificacion, calcularExpiracionVerificacion());
    await ServicioCorreo.enviarLinkVerificacion(usuario.email, tokenVerificacion);

    return { mensaje: 'Si el correo existe y no está verificado, te enviamos un nuevo link.' };
  },

  // ── Recuperación de contraseña ──────────────────────────────────
  solicitarRecuperacion: async ({ email }) => {
    const usuario = await RepositorioAutenticacion.buscarPorCorreo(email);
    // Mismo mensaje exista o no la cuenta, para no revelar correos registrados.
    if (!usuario) {
      return { mensaje: 'Si el correo está registrado, te enviamos un código para recuperar tu contraseña.' };
    }

    const codigo = ServicioCorreo.generarCodigo();
    await RepositorioAutenticacion.guardarCodigoRecuperacion(usuario.id, codigo, calcularExpiracion());
    await ServicioCorreo.enviarCodigoRecuperacion(usuario.email, codigo);

    return { mensaje: 'Si el correo está registrado, te enviamos un código para recuperar tu contraseña.' };
  },

  restablecerContrasena: async ({ email, codigo, password, contrasena, confirmPassword }) => {
    const claveNueva = password ?? contrasena;

    const usuario = await RepositorioAutenticacion.buscarPorCorreo(email);
    if (!usuario) throw { status: 400, message: 'El código ingresado no es válido.' };

    if (!usuario.codigo_recuperacion || usuario.codigo_recuperacion !== String(codigo)) {
      throw { status: 400, message: 'El código ingresado no es válido.' };
    }

    if (!usuario.codigo_recuperacion_expira || new Date() > new Date(usuario.codigo_recuperacion_expira)) {
      throw { status: 400, message: 'El código venció. Solicita uno nuevo.' };
    }

    if (!claveNueva || claveNueva.length < 8) {
      throw { status: 400, message: 'La contraseña debe tener al menos 8 caracteres.' };
    }

    if (confirmPassword !== undefined && claveNueva !== confirmPassword) {
      throw { status: 400, message: 'Las contraseñas no coinciden.' };
    }

    const hash = await bcrypt.hash(claveNueva, 10);
    await RepositorioAutenticacion.actualizarContrasena(usuario.id, hash);

    return { mensaje: 'Tu contraseña fue actualizada. Ya puedes iniciar sesión con la nueva contraseña.' };
  },
};

module.exports = ServicioAutenticacion;
