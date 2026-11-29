const RepositorioUsuario = require('../repositories/usuario.repository');
const ServicioUsuario = {

  async obtenerPerfil(id) {
    const perfil = await RepositorioUsuario.obtenerPerfil(id);
    if (!perfil || perfil.estado === 'bloqueado') {
      throw { status: 404, message: 'Usuario no encontrado' };
    }
    return perfil;
  },

  async actualizarPerfil(id, datos) {
    const base = await RepositorioUsuario.buscarPorId(id);
    if (!base) throw { status: 404, message: 'Usuario no encontrado' };

    await RepositorioUsuario.actualizarPerfilConProcedimiento(id, base.tipoUsuario, datos);

    return RepositorioUsuario.obtenerPerfil(id);
  },

  // Actualiza únicamente la foto de perfil
  async actualizarFotoPerfil(id, fotoUrl) {
    const base = await RepositorioUsuario.buscarPorId(id);
    if (!base) throw { status: 404, message: 'Usuario no encontrado' };

    // Guarda la foto en la tabla correspondiente
    await RepositorioUsuario.actualizarFotoPerfil(id, base.tipoUsuario, fotoUrl);

    return RepositorioUsuario.obtenerPerfil(id);
  },

  async buscar({ q = '', usuarioId, tipoUsuario = null, pagina = 1, limite = 12 }) {
    const desplazamiento = (pagina - 1) * limite;
    const tipoLimpio = tipoUsuario || null;
    const [usuarios, total] = await Promise.all([
      RepositorioUsuario.buscar({ q, usuarioId, tipoUsuario: tipoLimpio, limite, desplazamiento }),
      RepositorioUsuario.contarBusqueda({ q, usuarioId, tipoUsuario: tipoLimpio }),
    ]);
    return { usuarios, paginacion: { total, pagina, limite, totalPaginas: Math.ceil(total / limite) } };
  },

  async eliminarCuenta(id) {
    const emailEliminado = await RepositorioUsuario.eliminarCuenta(id);
    if (!emailEliminado) throw { status: 404, message: 'Usuario no encontrado' };
    return emailEliminado;
  },
};

module.exports = ServicioUsuario;