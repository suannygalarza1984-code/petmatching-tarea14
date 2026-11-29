const RepositorioNotificacion = require('../repositories/notificacion.repository');
const ServicioNotificacion = {

  /**
   * Crea una notificación. Usado internamente por otros servicios
   * (ej: publicacion.service llama a esto al dar like o comentar).
   */
  async crear(usuario_id, origen_id, tipo, mensaje, publicacion_id = null) {
    // No notificar si el usuario se hace una acción a sí mismo
    if (usuario_id === origen_id) return null;
    return RepositorioNotificacion.crear(usuario_id, origen_id, tipo, mensaje, publicacion_id);
  },

  async obtenerMias({ usuario_id, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    const [notificaciones, total] = await Promise.all([
      RepositorioNotificacion.buscarPorUsuario(usuario_id, { limit, offset }),
      RepositorioNotificacion.contarPorUsuario(usuario_id),
    ]);
    return {
      notificaciones,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async obtenerContadorNoLeidas(usuario_id) {
    const cantidad = await RepositorioNotificacion.contarNoLeidas(usuario_id);
    return { noLeidas: cantidad };
  },

  async marcarLeida(id, usuario_id) {
    const notificacion = await RepositorioNotificacion.marcarComoLeida(id, usuario_id);
    if (!notificacion) throw { status: 404, message: 'Notificación no encontrada' };
    return notificacion;
  },

  async marcarTodasLeidas(usuario_id) {
    const cantidad = await RepositorioNotificacion.marcarTodasComoLeidas(usuario_id);
    return { marcadas: cantidad };
  },

  async eliminar(id, usuario_id) {
    const notificacion = await RepositorioNotificacion.eliminar(id, usuario_id);
    if (!notificacion) throw { status: 404, message: 'Notificación no encontrada' };
    return notificacion;
  },

  // Al quitar un like, borra la notificación de "le gustó tu..." que se
  // había creado (si no, queda una notificación de un like que ya no existe).
  async eliminarPorLike({ usuario_id, origen_id, tipo, publicacion_id, mensaje }) {
    return RepositorioNotificacion.eliminarPorLike({ usuario_id, origen_id, tipo, publicacion_id, mensaje });
  },
};

module.exports = ServicioNotificacion;
