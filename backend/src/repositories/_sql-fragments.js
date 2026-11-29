/*
 * Estos fragmentos reemplazan lo que antes eran VIEWs de PostgreSQL
 * (vistaPerfiles, vistaPublicaciones, vistaMascotas, vistaMensajesNoLeidos).
 * En vez de vivir como objetos persistidos en la base de datos, ahora son
 * subconsultas SQL que se insertan directamente en las queries del backend
 * (vía interpolación de template string). La base de datos solo tiene
 * tablas: nada de VIEW, FUNCTION, PROCEDURE ni TRIGGER.
 *
 * Uso: `FROM ${FRAG.PERFILES} vp` en vez de `FROM "vistaPerfiles" vp`.
 */

// Antes: vista "vistaPerfiles" — resuelve el perfil de cualquier tipo de
// usuario (persona/refugio/veterinaria/admin) en una sola fila.
const PERFILES = `(
  SELECT
    u.id AS usuario_id,
    u.email,
    u.tipo_usuario,
    u.estado,
    u.creado_en,
    CASE u.tipo_usuario
        WHEN 'persona'     THEN p.nombres
        WHEN 'refugio'     THEN r.nombre_refugio
        WHEN 'veterinaria' THEN v.nombre_veterinaria
        WHEN 'admin'       THEN a.nombres
    END AS nombre_principal,
    CASE u.tipo_usuario
        WHEN 'persona' THEN p.apellidos
        WHEN 'admin'   THEN a.apellidos
        ELSE NULL
    END AS apellidos,
    CASE u.tipo_usuario
        WHEN 'persona'     THEN p.telefono
        WHEN 'refugio'     THEN r.telefono
        WHEN 'veterinaria' THEN v.telefono
        WHEN 'admin'       THEN a.telefono
    END AS telefono,
    CASE u.tipo_usuario
        WHEN 'persona'     THEN p.ciudad
        WHEN 'refugio'     THEN r.ciudad
        WHEN 'veterinaria' THEN v.ciudad
        WHEN 'admin'       THEN a.ciudad
    END AS ciudad,
    CASE u.tipo_usuario
        WHEN 'persona'     THEN p.foto_perfil
        WHEN 'refugio'     THEN r.foto_perfil
        WHEN 'veterinaria' THEN v.foto_perfil
        WHEN 'admin'       THEN a.foto_perfil
    END AS foto_perfil,
    CASE u.tipo_usuario
        WHEN 'persona'     THEN p.bio
        WHEN 'refugio'     THEN r.descripcion
        WHEN 'veterinaria' THEN v.servicios
        WHEN 'admin'       THEN a.bio
    END AS bio,
    p.fecha_nacimiento,
    r.nombre_refugio,
    r.ruc           AS refugio_ruc,
    r.direccion_fisica,
    r.descripcion   AS refugio_descripcion,
    v.nombre_veterinaria,
    v.ruc           AS vet_ruc,
    v.direccion     AS vet_direccion,
    v.especialidades,
    v.servicios,
    a.nombres       AS admin_nombres,
    a.apellidos     AS admin_apellidos,
    a.bio           AS admin_bio,
    p.id            AS persona_id,
    r.id            AS refugio_id,
    v.id            AS veterinaria_id,
    a.id            AS admin_id
  FROM usuarios u
  LEFT JOIN personas     p ON p.usuario_id = u.id
  LEFT JOIN refugios     r ON r.usuario_id = u.id
  LEFT JOIN veterinarias v ON v.usuario_id = u.id
  LEFT JOIN admins       a ON a.usuario_id = u.id
)`;

// Antes: vista "vistaPublicaciones" — publicaciones con el autor ya resuelto.
const PUBLICACIONES = `(
  SELECT
    p.id,
    p.usuario_id,
    p.tipo,
    p.contenido,
    p.imagen,
    p.likes_count,
    p.comentarios_count,
    p.creado_en,
    COALESCE(
        pe.nombres || ' ' || COALESCE(pe.apellidos, ''),
        r.nombre_refugio,
        v.nombre_veterinaria,
        a.nombres || ' ' || COALESCE(a.apellidos, '')
    ) AS autor,
    COALESCE(pe.foto_perfil, r.foto_perfil, v.foto_perfil, a.foto_perfil) AS autor_foto
  FROM publicaciones p
  JOIN  usuarios     u  ON u.id           = p.usuario_id
  LEFT JOIN personas     pe ON pe.usuario_id = u.id
  LEFT JOIN refugios     r  ON r.usuario_id  = u.id
  LEFT JOIN veterinarias v  ON v.usuario_id  = u.id
  LEFT JOIN admins       a  ON a.usuario_id  = u.id
)`;

// Antes: vista "vistaMascotas" — mascotas con raza y dueño resueltos.
const MASCOTAS = `(
  SELECT
    m.id,
    m.usuario_id,
    m.nombre,
    m.edad,
    m.sexo,
    m.descripcion,
    m.foto_principal,
    m.estado,
    m.latitud,
    m.longitud,
    m.raza_id,
    m.creado_en,
    rz.nombre AS raza_nombre,
    rz.tipo   AS raza_tipo,
    COALESCE(r.nombre_refugio, pe.nombres || ' ' || COALESCE(pe.apellidos,''), v.nombre_veterinaria) AS dueno_nombre,
    COALESCE(r.foto_perfil, pe.foto_perfil, v.foto_perfil) AS dueno_foto,
    u.tipo_usuario AS dueno_tipo
  FROM mascotas m
  JOIN  razas        rz  ON rz.id          = m.raza_id
  JOIN  usuarios     u   ON u.id           = m.usuario_id
  LEFT JOIN refugios     r   ON r.usuario_id  = u.id
  LEFT JOIN personas     pe  ON pe.usuario_id = u.id
  LEFT JOIN veterinarias v   ON v.usuario_id  = u.id
)`;

// Antes: vista "vistaMensajesNoLeidos" — mensajes sin leer, agrupados.
const MENSAJES_NO_LEIDOS = `(
  SELECT
    conversacion_id,
    usuario_id AS enviado_por,
    COUNT(*)   AS no_leidos
  FROM mensajes
  WHERE leido = FALSE
  GROUP BY conversacion_id, usuario_id
)`;

// Antes: función "fnEdadMascotaTexto(id)". Genera la misma expresión CASE,
// pero usando una columna "edad" que ya viene en el SELECT (sin ir a buscar
// el id de nuevo a la base de datos). alias = alias de tabla, ej: "m" o "vm".
function edadTexto(alias) {
  return `CASE
    WHEN ${alias}.edad IS NULL THEN 'Edad no especificada'
    WHEN ${alias}.edad = 1     THEN '1 año'
    ELSE ${alias}.edad || ' años'
  END`;
}

module.exports = { PERFILES, PUBLICACIONES, MASCOTAS, MENSAJES_NO_LEIDOS, edadTexto };
