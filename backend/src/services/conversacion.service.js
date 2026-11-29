const { RepositorioConversacion, RepositorioMensaje, RepositorioBloqueo } = require('../repositories/conversacion.repository');

const ServicioConversacion = {

  // Obtener o crear conversación directa entre 2 usuarios
  // usuarioA = usuario autenticado que inicia el chat (se guarda como "creado_por")
  async obtenerOCrearDirecta(usuarioA, usuarioB) {
    if (usuarioA === usuarioB) throw { status: 400, message: 'No puedes iniciar una conversación contigo mismo' };

    if (await RepositorioBloqueo.hayBloqueoEntre(usuarioA, usuarioB)) {
      throw { status: 403, message: 'No puedes iniciar una conversación con este usuario' };
    }

    const existente = await RepositorioConversacion.buscarDirecta(usuarioA, usuarioB);
    if (existente) return existente;

    return RepositorioConversacion.crear(usuarioA, usuarioB, usuarioA);
  },

  // Si el "otro" usuario de la conversación me bloqueó a mí, no debe verse
  // su nombre real ni su foto: aparece como "Usuario de PetMatching" y sin
  // foto, tanto en la lista de chats como dentro de la conversación.
  _anonimizarSiMeBloquearon(conversacion) {
    if (conversacion?.el_otro_me_bloqueo) {
      conversacion.otro_nombre = 'Usuario de PetMatching';
      conversacion.otro_foto = null;
    }
    return conversacion;
  },

  async obtenerMisConversaciones(usuario_id) {
    const conversaciones = await RepositorioConversacion.buscarPorUsuario(usuario_id);
    return conversaciones.map(c => this._anonimizarSiMeBloquearon(c));
  },

  async obtenerPorId(id, usuario_id) {
    const conversacion = await RepositorioConversacion.buscarPorId(id, usuario_id);
    if (!conversacion) throw { status: 404, message: 'Conversación no encontrada' };

    const esMiembro = await RepositorioConversacion.esParticipante(id, usuario_id);
    if (!esMiembro) throw { status: 403, message: 'No tienes acceso a esta conversación' };

    return this._anonimizarSiMeBloquearon(conversacion);
  },

  // ── Bloquear / desbloquear ──────────────────────────────────────
  async bloquearEnConversacion(conversacion_id, usuario_id) {
    const conversacion = await this.obtenerPorId(conversacion_id, usuario_id);
    await RepositorioBloqueo.bloquear(usuario_id, conversacion.otro_usuario_id);
    return { bloqueado: true, otroUsuarioId: conversacion.otro_usuario_id };
  },

  // Igual que bloquearEnConversacion, pero directo por el id del otro
  // usuario (por ejemplo, desde su perfil, donde puede que no exista
  // todavía una conversación con él).
  async bloquearUsuario(otroUsuarioId, usuario_id) {
    if (otroUsuarioId === usuario_id) throw { status: 400, message: 'No puedes bloquearte a ti mismo' };
    await RepositorioBloqueo.bloquear(usuario_id, otroUsuarioId);
    return { bloqueado: true, otroUsuarioId };
  },

  async desbloquear(otroUsuarioId, usuario_id) {
    await RepositorioBloqueo.desbloquear(usuario_id, otroUsuarioId);
    return { bloqueado: false };
  },

  // Para pintar el botón "Bloquear"/"Desbloquear" en el perfil de alguien.
  async obtenerEstadoBloqueo(otroUsuarioId, usuario_id) {
    const yoLoBloquee = await RepositorioBloqueo.yoLoBloquee(usuario_id, otroUsuarioId);
    return { yoLoBloquee };
  },

  // ── Ocultar/"eliminar" conversación (solo para quien la elimina) ─
  async eliminarConversacion(conversacion_id, usuario_id) {
    const esMiembro = await RepositorioConversacion.esParticipante(conversacion_id, usuario_id);
    if (!esMiembro) throw { status: 403, message: 'No tienes acceso a esta conversación' };

    const resultado = await RepositorioConversacion.ocultarParaUsuario(conversacion_id, usuario_id);
    if (!resultado) throw { status: 404, message: 'Conversación no encontrada' };
    return { eliminada: true };
  },

  // ── Mensajes ─────────────────────────────────────────────────────────────

  async enviarMensaje(conversacion_id, usuario_id, contenido) {
    const conversacion = await RepositorioConversacion.buscarPorId(conversacion_id, usuario_id);
    if (!conversacion) throw { status: 404, message: 'Conversación no encontrada' };

    const esMiembro = await RepositorioConversacion.esParticipante(conversacion_id, usuario_id);
    if (!esMiembro) throw { status: 403, message: 'No eres participante de esta conversación' };

    if (await RepositorioBloqueo.hayBloqueoEntre(usuario_id, conversacion.otro_usuario_id)) {
      throw { status: 403, message: 'No puedes enviar mensajes en esta conversación' };
    }

    if (!contenido?.trim()) throw { status: 400, message: 'El mensaje no puede estar vacío' };

    const mensaje = await RepositorioMensaje.crear(conversacion_id, usuario_id, contenido.trim());
    // Si alguno de los dos la había "eliminado" (ocultado), un mensaje nuevo la reactiva.
    await RepositorioConversacion.reactivarParaAmbos(conversacion_id);

    return mensaje;
  },

  async obtenerMensajes(conversacion_id, usuario_id, { page = 1, limit = 30 }) {
    const esMiembro = await RepositorioConversacion.esParticipante(conversacion_id, usuario_id);
    if (!esMiembro) throw { status: 403, message: 'No tienes acceso a esta conversación' };

    const offset = (page - 1) * limit;
    const [mensajes, total] = await Promise.all([
      RepositorioMensaje.buscarPorConversacion(conversacion_id, usuario_id, { limit, offset }),
      RepositorioMensaje.contarPorConversacion(conversacion_id, usuario_id),
    ]);

    await RepositorioMensaje.marcarComoLeido(conversacion_id, usuario_id);

    return { mensajes, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  },

  async buscarMensajes(conversacion_id, usuario_id, texto) {
    const esMiembro = await RepositorioConversacion.esParticipante(conversacion_id, usuario_id);
    if (!esMiembro) throw { status: 403, message: 'No tienes acceso a esta conversación' };
    if (!texto?.trim()) return [];

    return RepositorioMensaje.buscarPorTexto(conversacion_id, usuario_id, texto.trim());
  },

  async editarMensaje(mensaje_id, usuario_id, contenidoNuevo) {
    if (!contenidoNuevo?.trim()) throw { status: 400, message: 'El mensaje no puede quedar vacío' };

    const mensaje = await RepositorioMensaje.buscarPorId(mensaje_id);
    if (!mensaje) throw { status: 404, message: 'Mensaje no encontrado' };
    if (mensaje.usuario_id !== usuario_id) throw { status: 403, message: 'Solo puedes editar tus propios mensajes' };
    if (mensaje.eliminado) throw { status: 400, message: 'No puedes editar un mensaje eliminado' };

    const editado = await RepositorioMensaje.editar(mensaje_id, usuario_id, contenidoNuevo.trim());
    if (!editado) throw { status: 404, message: 'Mensaje no encontrado' };
    return editado;
  },

  // modo: 'todos' (solo el autor, se ve "Se eliminó este mensaje" para
  // ambos) o 'mi' (cualquiera de los 2, solo desaparece de mi vista).
  async eliminarMensaje(mensaje_id, usuario_id, modo = 'todos') {
    const mensaje = await RepositorioMensaje.buscarPorId(mensaje_id);
    if (!mensaje) throw { status: 404, message: 'Mensaje no encontrado' };

    const esMiembro = await RepositorioConversacion.esParticipante(mensaje.conversacion_id, usuario_id);
    if (!esMiembro) throw { status: 403, message: 'No tienes acceso a este mensaje' };

    if (modo === 'mi') {
      const resultado = await RepositorioMensaje.eliminarParaMi(mensaje_id, usuario_id);
      if (!resultado) throw { status: 404, message: 'Mensaje no encontrado' };
      return { paraMi: true, id: mensaje_id, conversacion_id: mensaje.conversacion_id };
    }

    // "Eliminar para todos": solo el autor del mensaje puede hacerlo (como en WhatsApp).
    if (mensaje.usuario_id !== usuario_id) throw { status: 403, message: 'Solo puedes eliminar tus propios mensajes para todos' };

    const resultado = await RepositorioMensaje.eliminar(mensaje_id, usuario_id);
    if (!resultado) throw { status: 404, message: 'Mensaje no encontrado' };
    return { ...resultado, conversacion_id: mensaje.conversacion_id };
  },

  // "Vaciar chat": borra (solo para mí) todos los mensajes de la conversación.
  async vaciarChat(conversacion_id, usuario_id) {
    const esMiembro = await RepositorioConversacion.esParticipante(conversacion_id, usuario_id);
    if (!esMiembro) throw { status: 403, message: 'No tienes acceso a esta conversación' };

    await RepositorioMensaje.vaciarParaMi(conversacion_id, usuario_id);
    return { vaciado: true };
  },
};

module.exports = ServicioConversacion;
