const RepositorioLugar = require('../repositories/lugar.repository');
const ServicioLugar = {

  // Crea un nuevo lugar.
  async crearLugar(usuario_id, datos) {
    return RepositorioLugar.crearLugar({ ...datos, usuario_id, });
  },

  // Obtiene todos los lugares con paginación.
  async obtenerLugares({ pagina = 1, limite = 10 }) {
    const desplazamiento = (pagina - 1) * limite;
    const [lugares, total] = await Promise.all([
      RepositorioLugar.obtenerTodos({
        limite,
        desplazamiento,
      }),
      RepositorioLugar.contar(), ]);

    return {
      lugares,
      pagination: {
        total,
        page: pagina,
        limit: limite,
        totalPages: Math.ceil(total / limite),
      },
    };
  },

  // Obtiene un lugar por su identificador.
  async obtenerLugarPorId(id) {
    const lugar = await RepositorioLugar.obtenerPorId(id);
    if (!lugar) {
      throw {  status: 404, message: 'Lugar no encontrado', };
    }

    return lugar;
  },

  // Obtiene todos los lugares verificados.
  async obtenerLugaresVerificados() {
    return RepositorioLugar.obtenerVerificados();
  },

  // Obtiene los lugares filtrados por tipo.
  async obtenerLugaresPorTipo(tipo, { pagina = 1, limite = 10 }) {
    const desplazamiento = (pagina - 1) * limite;

    const [lugares, total] = await Promise.all([ RepositorioLugar.obtenerPorTipo(tipo, {
        limite,
        desplazamiento,
      }),
      RepositorioLugar.contarPorTipo(tipo),
    ]);

    return {
      lugares,
      pagination: {
        total,
        page: pagina,
        limit: limite,
        totalPages: Math.ceil(total / limite),
      },
    };
  },

  // Actualiza un lugar.
  async actualizarLugar(id, usuario_id, datos) {
    const lugarActualizado = await RepositorioLugar.actualizarLugar(id, usuario_id, datos);
    if (!lugarActualizado) { throw { status: 404, message: 'Lugar no encontrado o sin permiso', };
    }
    return lugarActualizado;
  },

  // Elimina un lugar.
  async eliminarLugar(id, usuario_id) {
    const lugarEliminado = await RepositorioLugar.eliminarLugar(id, usuario_id);

    if (!lugarEliminado) { throw { status: 404, message: 'Lugar no encontrado o sin permiso', };
    }
    return lugarEliminado;
  },
};

module.exports = ServicioLugar;