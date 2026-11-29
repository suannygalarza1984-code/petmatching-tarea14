const RepositorioSeguidor = require('../repositories/seguidor.repository');
const ServicioNotificacion = require('./notificacion.service');
const ServicioSeguidor = {

  async seguir(seguidor_id, seguido_id) {
    if (seguidor_id === seguido_id) {
      throw { status: 400, message: 'No puedes seguirte a ti mismo' };
    }

    const yaLoSigue = await RepositorioSeguidor.esSeguidor(seguidor_id, seguido_id);
    if (yaLoSigue) throw { status: 409, message: 'Ya sigues a este usuario' };

    const relacion = await RepositorioSeguidor.seguir(seguidor_id, seguido_id);

    // Notificar al usuario seguido (sin await para no bloquear la respuesta)
    ServicioNotificacion.crear(
      seguido_id,
      seguidor_id,
      'seguidor',
      'ha comenzado a seguirte',
      null
    ).catch(() => {}); // silenciar errores de notificación

    return relacion;
  },

  async dejarDeSeguir(seguidor_id, seguido_id) {
    if (seguidor_id === seguido_id) {
      throw { status: 400, message: 'Acción no válida' };
    }

    const relacion = await RepositorioSeguidor.dejarDeSeguir(seguidor_id, seguido_id);
    if (!relacion) throw { status: 404, message: 'No sigues a este usuario' };
    return relacion;
  },

  async obtenerEstado(seguidor_id, seguido_id) {
    const esSeguidor = await RepositorioSeguidor.esSeguidor(seguidor_id, seguido_id);
    const [seguidores, siguiendo] = await Promise.all([
      RepositorioSeguidor.contarSeguidores(seguido_id),
      RepositorioSeguidor.contarSiguiendo(seguido_id),
    ]);
    return { esSeguidor, seguidores, siguiendo };
  },

  async obtenerSeguidores(usuario_id, { page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const [lista, total] = await Promise.all([
      RepositorioSeguidor.obtenerSeguidores(usuario_id, { limit, offset }),
      RepositorioSeguidor.contarSeguidores(usuario_id),
    ]);
    return {
      seguidores: lista,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async obtenerSiguiendo(usuario_id, { page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const [lista, total] = await Promise.all([
      RepositorioSeguidor.obtenerSiguiendo(usuario_id, { limit, offset }),
      RepositorioSeguidor.contarSiguiendo(usuario_id),
    ]);
    return {
      siguiendo: lista,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },
};

module.exports = ServicioSeguidor;
