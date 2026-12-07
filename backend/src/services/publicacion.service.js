const { RepositorioPublicacion, RepositorioLike, RepositorioComentario, RepositorioComentarioLike } = require('../repositories/publicacion.repository');
const ServicioNotificacion = require('./notificacion.service');
const RepositorioLugar = require('../repositories/lugar.repository');
const { exigirVerificacion } = require('../utils/reglas-verificacion');

// El frontend manda: tipo = 'mascota' | 'campana' | 'busqueda'
// La BD usa:         tipo_publicacion = 'general' | 'adopcion' | 'campana' | 'busqueda'
// Esta función normaliza el tipo que viene del frontend al tipo de la BD
function normalizarTipo(tipo) {
  const mapa = {
    mascota:  'adopcion',
    campana:  'campana',
    busqueda: 'busqueda',
    // también acepta los tipos originales de la BD directamente
    general:  'general',
    adopcion: 'adopcion',
  };
  return mapa[tipo] || 'general';
}

const ServicioPublicacion = {

  async crearPublicacion(usuario_id, data) {
    // RC-001: refugios y veterinarias deben estar verificados para publicar.
    exigirVerificacion(await RepositorioLugar.estadoVerificacionPorUsuario(usuario_id));

    // La columna en la BD se llama 'tipo' (tipo tipo_publicacion)
    const tipo      = normalizarTipo(data.tipo || data.tipo_publicacion);
    const contenido = data.contenido || null;
    const imagen    = data.imagen    || null;

    let detalle = null;
    if (data.detalle) {
      try {
        detalle = typeof data.detalle === 'string' ? JSON.parse(data.detalle) : data.detalle;
      } catch { detalle = null; }
    }

    return RepositorioPublicacion.crear(usuario_id, tipo, contenido, imagen, detalle);
  },

  async obtenerMapaBusqueda() {
    return RepositorioPublicacion.buscarBusquedaConCoordenadas();
  },

  async obtenerPublicaciones({ pagina = 1, limite = 10 }, usuarioActualId = null) {
    const desplazamiento = (pagina - 1) * limite;
    const [posts, total] = await Promise.all([
      RepositorioPublicacion.buscarTodas({ limite, desplazamiento, usuarioActualId }),
      RepositorioPublicacion.contar(),
    ]);
    return { posts, pagination: { total, page: pagina, limit: limite, totalPages: Math.ceil(total / limite) } };
  },

  async obtenerPublicacionPorId(id, usuarioActualId = null) {
    const pub = await RepositorioPublicacion.buscarPorId(id, usuarioActualId);
    if (!pub) throw { status: 404, message: 'Publicación no encontrada' };
    return pub;
  },

  async obtenerPublicacionesPorUsuario(usuario_id, { pagina = 1, limite = 10 }, usuarioActualId = null) {
    const desplazamiento = (pagina - 1) * limite;
    const [posts, total] = await Promise.all([
      RepositorioPublicacion.buscarPorUsuario(usuario_id, { limite, desplazamiento, usuarioActualId }),
      RepositorioPublicacion.contarPorUsuario(usuario_id),
    ]);
    return { posts, pagination: { total, page: pagina, limit: limite, totalPages: Math.ceil(total / limite) } };
  },

  async obtenerPublicacionesPorTipo(tipo, { pagina = 1, limite = 10 }, usuarioActualId = null) {
    const desplazamiento = (pagina - 1) * limite;
    const tipoDB = normalizarTipo(tipo);
    const [posts, total] = await Promise.all([
      RepositorioPublicacion.buscarPorTipo(tipoDB, { limite, desplazamiento, usuarioActualId }),
      RepositorioPublicacion.contarPorTipo(tipoDB),
    ]);
    return { posts, pagination: { total, page: pagina, limit: limite, totalPages: Math.ceil(total / limite) } };
  },

  async actualizarPublicacion(id, usuario_id, data) {
    const actualizada = await RepositorioPublicacion.actualizar(id, usuario_id, data);
    if (!actualizada) throw { status: 404, message: 'Publicación no encontrada o sin permiso' };
    return actualizada;
  },

  async eliminarPublicacion(id, usuario_id, esAdmin = false) {
    const eliminada = await RepositorioPublicacion.eliminar(id, usuario_id, esAdmin);
    if (!eliminada) throw { status: 404, message: 'Publicación no encontrada o sin permiso' };
    return eliminada;
  },

  async darQuitarLike(publicacion_id, usuario_id) {
    const pub = await RepositorioPublicacion.buscarPorId(publicacion_id);
    if (!pub) throw { status: 404, message: 'Publicación no encontrada' };

    const resultado = await RepositorioLike.alternar(publicacion_id, usuario_id);

    if (resultado.liked) {
      await RepositorioPublicacion.incrementarLikes(publicacion_id);
      await ServicioNotificacion.crear(
        pub.usuario_id,
        usuario_id,
        'like',
        'Le gustó tu publicación',
        publicacion_id
      );
    } else {
      await RepositorioPublicacion.decrementarLikes(publicacion_id);
      // Si quitó el like, la notificación de "le gustó tu publicación" ya no aplica.
      await ServicioNotificacion.eliminarPorLike({
        usuario_id: pub.usuario_id,
        origen_id: usuario_id,
        tipo: 'like',
        publicacion_id,
        mensaje: 'Le gustó tu publicación',
      });
    }

    return resultado;
  },

  async agregarComentario(publicacion_id, usuario_id, contenido, parent_comentario_id = null) {
    const pub = await RepositorioPublicacion.buscarPorId(publicacion_id);
    if (!pub) throw { status: 404, message: 'Publicación no encontrada' };
    if (!contenido?.trim()) throw { status: 400, message: 'El contenido del comentario es requerido' };

    // Si están respondiendo a un comentario, validamos que exista y que
    // pertenezca a esta misma publicación. Además, para no anidar más de
    // un nivel (comentario -> respuestas), si el comentario al que están
    // respondiendo YA es una respuesta, la nueva respuesta "sube" y queda
    // enganchada al comentario padre original.
    let parentId = null;
    if (parent_comentario_id) {
      const padre = await RepositorioComentario.buscarPorId(parent_comentario_id);
      if (!padre || padre.publicacion_id !== publicacion_id) {
        throw { status: 400, message: 'El comentario al que intentas responder no existe.' };
      }
      parentId = padre.parent_comentario_id || padre.id;
    }

    const comentario = await RepositorioComentario.crear(publicacion_id, usuario_id, contenido.trim(), parentId);
    await RepositorioPublicacion.incrementarComentarios(publicacion_id);

    // Notifica al dueño de la publicación, y también al autor del comentario
    // padre si es distinto (para que sepa que le respondieron).
    await ServicioNotificacion.crear(
      pub.usuario_id,
      usuario_id,
      'comentario',
      'Comentó en tu publicación',
      publicacion_id
    );
    if (parentId) {
      const padre = await RepositorioComentario.buscarPorId(parentId);
      if (padre && padre.usuario_id !== usuario_id && padre.usuario_id !== pub.usuario_id) {
        await ServicioNotificacion.crear(
          padre.usuario_id,
          usuario_id,
          'comentario',
          'Respondió a tu comentario',
          publicacion_id
        );
      }
    }

    return comentario;
  },

  async obtenerComentarios(publicacion_id, { pagina = 1, limite = 20 }, usuarioActualId = null) {
    const desplazamiento = (pagina - 1) * limite;
    const [comentarios, total] = await Promise.all([
      RepositorioComentario.buscarPorPublicacion(publicacion_id, { limite, desplazamiento }, usuarioActualId),
      RepositorioComentario.contarPorPublicacion(publicacion_id),
    ]);
    return { comentarios, pagination: { total, page: pagina, limit: limite, totalPages: Math.ceil(total / limite) } };
  },

  async eliminarComentario(id, usuario_id, publicacion_id) {
    const cantidadABorrar = await RepositorioComentario.contarConRespuestas(id);
    const eliminado = await RepositorioComentario.eliminar(id, usuario_id);
    if (!eliminado) throw { status: 404, message: 'Comentario no encontrado o sin permiso' };
    for (let i = 0; i < cantidadABorrar; i++) {
      await RepositorioPublicacion.decrementarComentarios(publicacion_id);
    }
    return eliminado;
  },

  async darQuitarLikeComentario(comentario_id, usuario_id) {
    const comentario = await RepositorioComentario.buscarPorId(comentario_id);
    if (!comentario) throw { status: 404, message: 'Comentario no encontrado' };

    const resultado = await RepositorioComentarioLike.alternar(comentario_id, usuario_id);

    if (resultado.liked) {
      await ServicioNotificacion.crear(
        comentario.usuario_id,
        usuario_id,
        'like',
        'Le gustó tu comentario',
        comentario.publicacion_id
      );
    } else {
      await ServicioNotificacion.eliminarPorLike({
        usuario_id: comentario.usuario_id,
        origen_id: usuario_id,
        tipo: 'like',
        publicacion_id: comentario.publicacion_id,
        mensaje: 'Le gustó tu comentario',
      });
    }

    return resultado;
  },
};

module.exports = ServicioPublicacion;
