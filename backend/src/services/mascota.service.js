const RepositorioMascota = require('../repositories/mascota.repository');
const ServicioRaza = require('./raza.service');
const RepositorioLugar = require('../repositories/lugar.repository');
const { exigirVerificacion } = require('../utils/reglas-verificacion');
const TIPOS_VALIDOS = [
  'perro',
  'gato',
  'otro',
];


function normalizarTipo(tipo) {

  if (!tipo) return tipo;

  const valor = tipo.toString().toLowerCase().trim();

  return TIPOS_VALIDOS.includes(valor)
    ? valor
    : tipo;
}


const SALUD_VALIDA = [
  'excelente',
  'buena',
  'regular',
  'mala',
];


function normalizarSalud(salud) {

  if (!salud) return null;

  const valor = salud.toString().toLowerCase().trim();

  return SALUD_VALIDA.includes(valor)
    ? valor
    : null;
}


function normalizarVacunado(vacunado) {

  if (
    vacunado === true ||
    vacunado === 'true' ||
    vacunado === 'si' ||
    vacunado === 'sí'
  ) {
    return true;
  }


  if (
    vacunado === false ||
    vacunado === 'false' ||
    vacunado === 'no'
  ) {
    return false;
  }


  return null;
}
const ServicioMascota = {

  async crearMascota(usuario_id, datos) {

    // RC-001: refugios y veterinarias deben estar verificados para registrar mascotas.
    exigirVerificacion(await RepositorioLugar.estadoVerificacionPorUsuario(usuario_id));

    if (datos.tipo) {
      datos.tipo = normalizarTipo(datos.tipo);
    }

    if ('salud' in datos) {
      datos.salud = normalizarSalud(datos.salud);
    }

    if ('vacunado' in datos) {
      datos.vacunado = normalizarVacunado(datos.vacunado);
    }

    // La raza ahora llega como texto libre desde el formulario (antes era
    // un combobox con raza_id). La resolvemos contra el catálogo de razas
    // (buscando o creando) para que el matching por raza_id no se rompa.
    if (datos.raza) {
      const raza = await ServicioRaza.resolverRazaPorTexto(datos.raza, datos.tipo);
      datos.raza_id = raza.id;
    }

    return RepositorioMascota.create({
      ...datos,
      usuario_id,
    });
  },


  async obtenerMascotas({ pagina = 1, limite = 10 }) {

    const desplazamiento = (pagina - 1) * limite;

    const [mascotas, total] = await Promise.all([
      RepositorioMascota.findAll({ limit: limite, offset: desplazamiento }),
      RepositorioMascota.count(),
    ]);


    return {
      mascotas,
      pagination: {
        total,
        page: pagina,
        limit: limite,
        totalPages: Math.ceil(total / limite),
      },
    };
  },


  async obtenerMascotaPorId(id) {

    const mascota = await RepositorioMascota.findById(id);

    if (!mascota) {
      throw {
        status: 404,
        message: 'Mascota no encontrada',
      };
    }

    return mascota;
  },


  async obtenerMascotasPorUsuario(usuario_id) {
    return RepositorioMascota.findByUsuario(usuario_id);
  },


  async actualizarMascota(id, usuario_id, datos) {

    if ('salud' in datos) {
      datos.salud = normalizarSalud(datos.salud);
    }

    if ('vacunado' in datos) {
      datos.vacunado = normalizarVacunado(datos.vacunado);
    }

    if (datos.tipo) {
      datos.tipo = normalizarTipo(datos.tipo);
    }

    // Igual que en crearMascota: si viene "raza" como texto, la resolvemos
    // contra el catálogo. Se necesita el tipo para saber en qué especie
    // crearla si es una raza nueva; si no lo mandan, buscamos la mascota
    // actual para tomar su tipo desde su raza actual.
    if (datos.raza) {
      let tipoParaRaza = datos.tipo;
      if (!tipoParaRaza) {
        const actual = await RepositorioMascota.findById(id);
        tipoParaRaza = actual?.tipo_mascota || actual?.raza_tipo || null;
      }
      const raza = await ServicioRaza.resolverRazaPorTexto(datos.raza, tipoParaRaza);
      datos.raza_id = raza.id;
    }


    const mascotaActualizada =
      await RepositorioMascota.update(id, usuario_id, datos);


    if (!mascotaActualizada) {
      throw {
        status: 404,
        message: 'Mascota no encontrada o sin permiso',
      };
    }


    return mascotaActualizada;
  },


  async eliminarMascota(id, usuario_id, esAdmin = false) {

    const mascotaEliminada =
      await RepositorioMascota.delete(id, usuario_id, esAdmin);


    if (!mascotaEliminada) {
      throw {
        status: 404,
        message: 'Mascota no encontrada o sin permiso',
      };
    }


    return mascotaEliminada;
  },


  async obtenerMascotasPorEstado(estado, { pagina = 1, limite = 10 }) {

    const desplazamiento = (pagina - 1) * limite;


    const [mascotas, total] = await Promise.all([
      RepositorioMascota.findByEstado(estado, { limit: limite, offset: desplazamiento }),
      RepositorioMascota.countByEstado(estado),
    ]);


    return {
      mascotas,
      pagination: {
        total,
        page: pagina,
        limit: limite,
        totalPages: Math.ceil(total / limite),
      },
    };
  },


  async buscarMascotas({
    textoBusqueda = '',
    estado = null,
    tipo = null,
    pagina = 1,
    limite = 12,
  }) {

    const desplazamiento = (pagina - 1) * limite;


    const [mascotas, total] = await Promise.all([
      RepositorioMascota.search({
        q: textoBusqueda,
        estado,
        tipo,
        limit: limite,
        offset: desplazamiento,
      }),

      RepositorioMascota.searchCount({
        q: textoBusqueda,
        estado,
        tipo,
      }),
    ]);


    return {
      mascotas,
      pagination: {
        total,
        page: pagina,
        limit: limite,
        totalPages: Math.ceil(total / limite),
      },
    };
  },

};


module.exports = ServicioMascota;