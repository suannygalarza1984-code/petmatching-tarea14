const RepositorioRaza = require('../repositories/raza.repository');

const ServicioRaza = {

  async obtenerRazas() {
    return RepositorioRaza.obtenerTodas();
  },

  async obtenerRazaPorId(id) {
    const raza = await RepositorioRaza.obtenerPorId(id);
    if (!raza) {
      throw { status: 404, message: 'Raza no encontrada' };
    }
    return raza;
  },

  async obtenerRazasPorTipo(tipo) {
    const tipoNormalizado = tipo ? tipo.toLowerCase().trim() : tipo;
    return RepositorioRaza.obtenerPorTipo(tipoNormalizado);
  },

  async crearRaza(datos) {
    if (datos.tipo) {
      datos.tipo = datos.tipo.toLowerCase().trim();
    }
    return RepositorioRaza.crear(datos);
  },

  // Usado cuando la raza llega como texto libre desde el formulario
  // (agregar mascota). Valida longitud/cantidad de palabras igual que el
  // frontend, y resuelve el id de la raza en el catálogo (creándola si
  // hace falta) para que se pueda guardar en mascotas.raza_id.
  async resolverRazaPorTexto(nombre, tipo) {
    const nombreLimpio = (nombre || '').toString().trim();

    if (!nombreLimpio) {
      throw { status: 400, message: 'La raza es requerida.' };
    }
    if (nombreLimpio.length > 50) {
      throw { status: 400, message: 'El nombre de la raza es demasiado largo (máx. 50 caracteres).' };
    }

    const palabras = nombreLimpio.split(/\s+/).filter(Boolean);
    if (palabras.length > 4) {
      throw { status: 400, message: 'El nombre de la raza puede tener como máximo 4 palabras.' };
    }
    if (!/^[a-zA-ZÁÉÍÓÚÜÑáéíóúüñ' -]+$/.test(nombreLimpio)) {
      throw { status: 400, message: 'El nombre de la raza solo puede tener letras.' };
    }

    const tipoNormalizado = tipo ? tipo.toString().toLowerCase().trim() : null;
    if (!['perro', 'gato', 'otro'].includes(tipoNormalizado)) {
      throw { status: 400, message: 'Tipo de mascota no válido.' };
    }

    return RepositorioRaza.obtenerOCrearPorNombre({ nombre: nombreLimpio, tipo: tipoNormalizado });
  },
};

module.exports = ServicioRaza;
