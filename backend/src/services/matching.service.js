const RepositorioMatching = require('../repositories/matching.repository');
const ServicioNotificacion = require('./notificacion.service');

/*
 * ── Algoritmo de afinidad (Nivel 1: reglas ponderadas) ──────────────
 * En vez de ORDER BY RANDOM(), puntuamos cada candidata según:
 *   - Raza que el usuario ya ha likeado antes           (peso alto)
 *   - Misma especie/tipo que sus likes anteriores        (peso medio)
 *   - Edad similar al promedio de lo que le ha gustado    (peso medio)
 *   - Cercanía geográfica a sus propias mascotas          (peso medio)
 *   - Publicaciones recientes                              (peso bajo)
 *
 * Es intencionalmente simple: no requiere ML ni infraestructura nueva,
 * y con pocos datos de un usuario nuevo, sencillamente no suma puntos
 * en esos criterios y el orden cae de vuelta a "más reciente primero".
 */
const PESOS = {
  RAZA_COINCIDE: 40,
  TIPO_COINCIDE: 20,
  EDAD_CERCANA: 15,
  DISTANCIA_CERCANA: 15,
  RECIENTE: 10,
};

const RADIO_TIERRA_KM = 6371;

function distanciaKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return RADIO_TIERRA_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Construye el "perfil de gustos" del usuario a partir de sus likes pasados.
function construirPerfilGustos(likesPasados) {
  if (!likesPasados.length) return null;

  const conteoRazas = {};
  const conteoTipos = {};
  let sumaEdad = 0;
  let conEdad = 0;

  for (const like of likesPasados) {
    conteoRazas[like.raza_id] = (conteoRazas[like.raza_id] || 0) + 1;
    conteoTipos[like.tipo_mascota] = (conteoTipos[like.tipo_mascota] || 0) + 1;
    if (like.edad != null) {
      sumaEdad += like.edad;
      conEdad += 1;
    }
  }

  return {
    razasFavoritas: new Set(Object.keys(conteoRazas).map(Number)),
    tiposFavoritos: new Set(Object.keys(conteoTipos)),
    edadPromedio: conEdad ? sumaEdad / conEdad : null,
  };
}

function calcularPuntaje(candidata, perfilGustos, ubicacionReferencia) {
  let puntaje = 0;

  if (perfilGustos) {
    if (perfilGustos.razasFavoritas.has(candidata.raza_id)) {
      puntaje += PESOS.RAZA_COINCIDE;
    }
    if (perfilGustos.tiposFavoritos.has(candidata.tipo_mascota)) {
      puntaje += PESOS.TIPO_COINCIDE;
    }
    if (perfilGustos.edadPromedio != null && candidata.edad != null) {
      const diferencia = Math.abs(candidata.edad - perfilGustos.edadPromedio);
      // Entre más cerca de su edad promedio preferida, más puntos (hasta 3 años de diferencia).
      if (diferencia <= 3) {
        puntaje += PESOS.EDAD_CERCANA * (1 - diferencia / 3);
      }
    }
  }

  if (ubicacionReferencia && candidata.latitud != null && candidata.longitud != null) {
    const km = distanciaKm(
      ubicacionReferencia.latitud, ubicacionReferencia.longitud,
      Number(candidata.latitud), Number(candidata.longitud)
    );
    // Puntos decrecientes hasta los 50km; más lejos de eso, no suma.
    if (km <= 50) {
      puntaje += PESOS.DISTANCIA_CERCANA * (1 - km / 50);
    }
  }

  // Publicaciones de los últimos 7 días reciben un pequeño empujón.
  const diasDesdePublicada = (Date.now() - new Date(candidata.creado_en).getTime()) / 86400000;
  if (diasDesdePublicada <= 7) {
    puntaje += PESOS.RECIENTE * (1 - diasDesdePublicada / 7);
  }

  return puntaje;
}

const ServicioMatching = {

  async obtenerCandidatas(usuario_id, limit = 10) {
    // Trae un pool más grande que el límite final para tener margen de
    // reordenar por afinidad sin quedarnos cortos de candidatas.
    const poolSize = Math.max(limit * 6, 60);

    const [pool, likesPasados, ubicacionReferencia] = await Promise.all([
      RepositorioMatching.obtenerPoolCandidatas(usuario_id, poolSize),
      RepositorioMatching.obtenerPreferenciasPorLikes(usuario_id),
      RepositorioMatching.obtenerUbicacionReferencia(usuario_id),
    ]);

    const perfilGustos = construirPerfilGustos(likesPasados);

    const candidatasPuntuadas = pool.map((candidata) => ({
      candidata,
      puntaje: calcularPuntaje(candidata, perfilGustos, ubicacionReferencia),
    }));

    candidatasPuntuadas.sort((a, b) => b.puntaje - a.puntaje);

    return candidatasPuntuadas.slice(0, limit).map((c) => c.candidata);
  },

  async obtenerDetalle(id) {
    const mascota = await RepositorioMatching.buscarDetallePorId(id);
    if (!mascota) throw { status: 404, message: 'Mascota no encontrada' };
    return mascota;
  },

  async deslizar(mascota_id, usuario_id, tipo) {
    if (!['like', 'dislike'].includes(tipo)) {
      throw { status: 400, message: 'Tipo de deslizada inválido' };
    }

    const mascota = await RepositorioMatching.buscarDetallePorId(mascota_id);
    if (!mascota) throw { status: 404, message: 'Mascota no encontrada' };

    if (mascota.usuario_id === usuario_id) {
      throw { status: 400, message: 'No puedes hacer match con tu propia mascota' };
    }

    const registro = await RepositorioMatching.registrarDeslizada(mascota_id, usuario_id, tipo);

    if (tipo === 'like') {
      // Notificar al dueño de la mascota (sin await para no bloquear la respuesta)
      ServicioNotificacion.crear(
        mascota.usuario_id,
        usuario_id,
        'adopcion',
        `le hicieron match a ${mascota.nombre}`,
        null
      ).catch(() => {}); // silenciar errores de notificación
    }

    return {
      ...registro,
      mascota_nombre: mascota.nombre,
      match: tipo === 'like',
    };
  },

  async obtenerMisMatches(usuario_id) {
    return RepositorioMatching.obtenerMisMatches(usuario_id);
  },
};

module.exports = ServicioMatching;
