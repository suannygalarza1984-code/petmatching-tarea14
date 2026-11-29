const RepositorioReportes = require('../repositories/reportes.repository');
const ServicioNotificacion = require('./notificacion.service');
const conexionBaseDatos = require('../data/db');

const MOTIVOS_VALIDOS = ['spam', 'contenido_inapropiado', 'no_es_mascota', 'acoso', 'informacion_falsa', 'otro'];
// 'mascota' es lo que se reporta desde la pantalla de Matching (reportar un
// match): apunta a mascotas.id, igual que 'publicacion' apunta a publicaciones.id.
const TIPOS_CONTENIDO_VALIDOS = ['publicacion', 'comentario', 'usuario', 'mascota'];

// Confirma que el contenido reportado exista de verdad antes de aceptar el
// reporte (evita reportes basura contra ids inventados).
async function existeContenido(tipoContenido, contenidoId) {
  const tabla = { publicacion: 'publicaciones', comentario: 'comentarios', usuario: 'usuarios', mascota: 'mascotas' }[tipoContenido];
  const { rows } = await conexionBaseDatos.query(`SELECT 1 FROM ${tabla} WHERE id = $1;`, [contenidoId]);
  return rows.length > 0;
}

const ServicioReportes = {
  async crear({ usuarioReportaId, tipoContenido, contenidoId, motivo, descripcion }) {
    if (!TIPOS_CONTENIDO_VALIDOS.includes(tipoContenido)) {
      throw { status: 400, message: 'Tipo de contenido inválido' };
    }
    if (!MOTIVOS_VALIDOS.includes(motivo)) {
      throw { status: 400, message: 'Motivo de reporte inválido' };
    }
    if (!(await existeContenido(tipoContenido, contenidoId))) {
      throw { status: 404, message: 'El contenido que intentas reportar ya no existe' };
    }

    const duplicado = await RepositorioReportes.buscarDuplicado({ usuarioReportaId, tipoContenido, contenidoId });
    if (duplicado) {
      throw { status: 409, message: 'Ya reportaste este contenido, un admin lo revisará pronto' };
    }

    const reporte = await RepositorioReportes.crear({ usuarioReportaId, tipoContenido, contenidoId, motivo, descripcion });

    // Avisar a todos los administradores de que llegó un reporte nuevo.
    const etiquetasTipo = { publicacion: 'una publicación', comentario: 'un comentario', usuario: 'un usuario', mascota: 'un match' };
    const mensaje = `Se denunció ${etiquetasTipo[tipoContenido] || 'contenido'}. Motivo: ${motivo}.`;
    const idsAdmins = await RepositorioReportes.listarIdsAdmins();
    // publicacion_id solo puede referenciar la tabla "publicaciones" (FK);
    // para el resto de tipos (mascota/comentario/usuario) queda en null.
    const publicacionIdParaNotificar = tipoContenido === 'publicacion' ? contenidoId : null;
    await Promise.all(
      idsAdmins.map(adminId =>
        ServicioNotificacion.crear(adminId, usuarioReportaId, 'reporte', mensaje, publicacionIdParaNotificar)
      )
    );

    return reporte;
  },

  async listar({ estado, tipoContenido, pagina = 1, limite = 20 }) {
    const desplazamiento = (pagina - 1) * limite;
    const [reportes, total] = await Promise.all([
      RepositorioReportes.listar({ estado, tipoContenido, limite, desplazamiento }),
      RepositorioReportes.contar({ estado, tipoContenido }),
    ]);
    return { reportes, pagination: { total, page: pagina, limit: limite, totalPages: Math.ceil(total / limite) } };
  },

  // El admin puede: marcar como revisado (sin acción), descartar (reporte
  // infundado), o revisado + eliminar el contenido reportado.
  async resolver(reporteId, { estado, adminId, eliminarContenido = false }) {
    if (!['revisado', 'descartado'].includes(estado)) {
      throw { status: 400, message: 'Estado de resolución inválido' };
    }
    const reporte = await RepositorioReportes.buscarPorId(reporteId);
    if (!reporte) throw { status: 404, message: 'Reporte no encontrado' };

    if (eliminarContenido && estado === 'revisado') {
      const tabla = { publicacion: 'publicaciones', comentario: 'comentarios', usuario: 'usuarios', mascota: 'mascotas' }[reporte.tipo_contenido];
      // Los usuarios no se eliminan, se bloquean, para no perder integridad referencial (chats, matches, etc.)
      if (reporte.tipo_contenido === 'usuario') {
        await conexionBaseDatos.query(`UPDATE usuarios SET estado = 'bloqueado' WHERE id = $1;`, [reporte.contenido_id]);
      } else {
        // Antes de borrar, guardamos quién era el dueño para poder avisarle
        // (sin decirle quién lo denunció, solo el motivo general).
        const { rows } = await conexionBaseDatos.query(`SELECT usuario_id FROM ${tabla} WHERE id = $1;`, [reporte.contenido_id]);
        const duenoId = rows[0]?.usuario_id ?? null;

        await conexionBaseDatos.query(`DELETE FROM ${tabla} WHERE id = $1;`, [reporte.contenido_id]);

        if (duenoId) {
          const etiquetasTipo = { publicacion: 'una publicación', comentario: 'un comentario', mascota: 'una mascota' };
          const etiquetasMotivo = {
            spam: 'spam o publicidad',
            contenido_inapropiado: 'contenido inapropiado',
            no_es_mascota: 'no ser una mascota real',
            acoso: 'acoso o lenguaje ofensivo',
            informacion_falsa: 'información falsa',
            otro: 'infringir las normas de la comunidad',
          };
          const mensaje = `Se eliminó ${etiquetasTipo[reporte.tipo_contenido] || 'contenido'} tuya por ${etiquetasMotivo[reporte.motivo] || 'infringir las normas de la comunidad'}.`;
          // origen_id en null a propósito: esto es un aviso del sistema, no
          // debe verse como si lo hubiera mandado el admin que lo eliminó.
          await ServicioNotificacion.crear(duenoId, null, 'sistema', mensaje, null);
        }
      }
    }

    return RepositorioReportes.actualizarEstado(reporteId, { estado, adminId });
  },
};

module.exports = ServicioReportes;
