const pool = require('../data/db');
const FRAG = require('./_sql-fragments');

/*
 * Repository = solo acceso a datos, sin reglas de negocio ni scoring.
 * El cálculo de afinidad vive en services/matching.service.js.
 */
const RepositorioMatching = {
  // Trae un pool de candidatas más grande que el límite final; el service
  // las puntúa y recorta. Así el scoring no depende de hacerlo todo en SQL.
  obtenerPoolCandidatas: async (usuario_id, poolSize = 60) => {
    const { rows } = await pool.query(`SELECT
  vm.id,
  vm.usuario_id,
  vm.nombre,
  vm.edad,
  ${FRAG.edadTexto('vm')} AS edad_texto,
  vm.sexo,
  vm.descripcion,
  vm.foto_principal,
  vm.estado,
  vm.creado_en,
  vm.latitud,
  vm.longitud,
  vm.raza_id,
  m.salud,
  m.vacunado,
  vm.raza_nombre,
  vm.raza_tipo AS tipo_mascota,
  u.id AS dueno_id,
  u.tipo_usuario,
  vm.dueno_nombre,
  COALESCE(per.ciudad, ref.ciudad, vet.ciudad) AS dueno_ciudad,
  vm.dueno_foto
FROM ${FRAG.MASCOTAS} vm
JOIN mascotas m ON m.id = vm.id
JOIN usuarios u ON u.id = vm.usuario_id
LEFT JOIN personas per ON per.usuario_id = u.id
LEFT JOIN refugios ref ON ref.usuario_id = u.id
LEFT JOIN veterinarias vet ON vet.usuario_id = u.id
WHERE vm.estado = 'disponible'
  AND vm.usuario_id <> $1
  AND u.estado = 'activo'
  AND vm.id NOT IN (SELECT mascota_id FROM matches WHERE usuario_id = $1)
ORDER BY vm.creado_en DESC
LIMIT $2;`, [usuario_id, poolSize]);
    return rows;
  },

  buscarDetallePorId: async (id) => {
    const { rows } = await pool.query(`SELECT
  vm.id,
  vm.usuario_id,
  vm.nombre,
  vm.edad,
  ${FRAG.edadTexto('vm')} AS edad_texto,
  vm.sexo,
  vm.descripcion,
  vm.foto_principal,
  vm.estado,
  vm.latitud,
  vm.longitud,
  m.salud,
  m.vacunado,
  vm.raza_nombre,
  vm.raza_tipo AS tipo_mascota,
  u.id AS dueno_id,
  u.tipo_usuario,
  vm.dueno_nombre,
  COALESCE(per.ciudad, ref.ciudad, vet.ciudad) AS dueno_ciudad,
  vm.dueno_foto
FROM ${FRAG.MASCOTAS} vm
JOIN mascotas m ON m.id = vm.id
JOIN usuarios u ON u.id = vm.usuario_id
LEFT JOIN personas per ON per.usuario_id = u.id
LEFT JOIN refugios ref ON ref.usuario_id = u.id
LEFT JOIN veterinarias vet ON vet.usuario_id = u.id
WHERE vm.id = $1;`, [id]);
    return rows[0] || null;
  },

  registrarDeslizada: async (mascota_id, usuario_id, tipo) => {
    const { rows } = await pool.query(`INSERT INTO matches (mascota_id, usuario_id, tipo)
VALUES ($1, $2, $3)
ON CONFLICT (mascota_id, usuario_id)
DO UPDATE SET tipo = EXCLUDED.tipo, creado_en = CURRENT_TIMESTAMP
RETURNING *;`, [mascota_id, usuario_id, tipo]);
    return rows[0];
  },

  obtenerMisMatches: async (usuario_id) => {
    const { rows } = await pool.query(`SELECT
  mt.id AS match_id,
  mt.tipo AS match_tipo,
  mt.creado_en AS match_creado_en,
  vm.id,
  vm.nombre,
  vm.edad,
  ${FRAG.edadTexto('vm')} AS edad_texto,
  vm.foto_principal,
  vm.raza_nombre,
  u.id AS dueno_id,
  vm.dueno_nombre
FROM matches mt
JOIN ${FRAG.MASCOTAS} vm ON vm.id = mt.mascota_id
JOIN usuarios u ON u.id = vm.usuario_id
WHERE mt.usuario_id = $1 AND mt.tipo = 'like'
  AND u.estado = 'activo'
ORDER BY mt.creado_en DESC;`, [usuario_id]);
    return rows;
  },

  // ── Datos para calcular afinidad ─────────────────────────────────

  // Razas y tipos que este usuario ya ha likeado, para pesar candidatas parecidas.
  obtenerPreferenciasPorLikes: async (usuario_id) => {
    const { rows } = await pool.query(`SELECT
  m.raza_id,
  r.tipo AS tipo_mascota,
  m.edad
FROM matches mt
JOIN mascotas m ON m.id = mt.mascota_id
JOIN razas r ON r.id = m.raza_id
WHERE mt.usuario_id = $1 AND mt.tipo = 'like';`, [usuario_id]);
    return rows;
  },

  // Punto de referencia geográfico: promedio de lat/lng de las mascotas
  // que este usuario ya tiene publicadas (si es refugio/persona con mascotas propias).
  obtenerUbicacionReferencia: async (usuario_id) => {
    const { rows } = await pool.query(`SELECT
  AVG(latitud)::float  AS latitud,
  AVG(longitud)::float AS longitud
FROM mascotas
WHERE usuario_id = $1 AND latitud IS NOT NULL AND longitud IS NOT NULL;`, [usuario_id]);
    return rows[0]?.latitud != null ? rows[0] : null;
  },
};

module.exports = RepositorioMatching;
