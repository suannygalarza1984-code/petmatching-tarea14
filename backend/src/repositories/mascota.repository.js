const pool = require('../data/db');
const FRAG = require('./_sql-fragments');

const RepositorioMascota = {

  async create({
    usuario_id,
    raza_id,
    nombre,
    edad,
    sexo,
    descripcion,
    foto_principal,
    estado,
    latitud,
    longitud,
    salud,
    vacunado,
  }) {

    const { rows } = await pool.query(
      `
      INSERT INTO mascotas (
        usuario_id,
        raza_id,
        nombre,
        edad,
        sexo,
        descripcion,
        foto_principal,
        estado,
        latitud,
        longitud,
        salud,
        vacunado,
        creado_en
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW()
      )
      RETURNING *;
      `,
      [
        usuario_id,
        raza_id ? Number(raza_id) : null,
        nombre || null,
        edad != null ? Number(edad) : null,
        sexo || null,
        descripcion || null,
        foto_principal || null,
        estado || 'en_adopcion',
        latitud != null ? Number(latitud) : null,
        longitud != null ? Number(longitud) : null,
        salud || null,
        typeof vacunado === 'boolean' ? vacunado : null,
      ]
    );

    const mascota = rows[0];

    // Antes: trigger "trMascotaCreada" insertaba esto automáticamente en
    // PostgreSQL. Ahora es un insert explícito aquí, en el mismo lugar
    // donde se crea la mascota.
    await pool.query(
      `INSERT INTO auditoria_mascotas (mascota_id, accion, detalle) VALUES ($1, 'creada', $2);`,
      [mascota.id, `Mascota "${mascota.nombre}" registrada`]
    );

    return mascota;
  },


  async findById(id) {

    // Usa la vista vistaMascotas (raza + dueño ya resueltos) en vez de
    // repetir el LEFT JOIN a razas/usuarios/personas/refugios/veterinarias.
    // salud y vacunado no están en la vista, así que se traen aparte.
    const { rows } = await pool.query(
      `
      SELECT
        vm.*,
        vm.raza_tipo AS tipo_mascota,
        m.salud,
        m.vacunado,
        ${FRAG.edadTexto('vm')} AS edad_texto
      FROM ${FRAG.MASCOTAS} vm
      JOIN mascotas m ON m.id = vm.id
      WHERE vm.id = $1;
      `,
      [id]
    );

    return rows[0] || null;
  },


  async findByUsuario(usuario_id) {

    const { rows } = await pool.query(
      `
      SELECT
        vm.*,
        vm.raza_tipo AS tipo_mascota,
        m.salud,
        m.vacunado,
        ${FRAG.edadTexto('vm')} AS edad_texto
      FROM ${FRAG.MASCOTAS} vm
      JOIN mascotas m ON m.id = vm.id
      JOIN usuarios u ON u.id = vm.usuario_id
      WHERE vm.usuario_id = $1
        AND u.estado = 'activo'
      ORDER BY vm.creado_en DESC;
      `,
      [usuario_id]
    );

    return rows;
  },


  async count() {

    const { rows } = await pool.query(
      `SELECT COUNT(*)
      FROM mascotas m
      JOIN usuarios u ON u.id = m.usuario_id
      WHERE u.estado = 'activo';`
    );

    return Number(rows[0].count);
  },
    async findAll({ limit = 10, offset = 0 }) {

    const { rows } = await pool.query(
      `
      SELECT
        vm.*,
        vm.raza_tipo AS tipo_mascota,
        vm.dueno_foto AS foto_dueno,
        m.salud,
        m.vacunado,
        u.email,
        ${FRAG.edadTexto('vm')} AS edad_texto
      FROM ${FRAG.MASCOTAS} vm
      JOIN mascotas m ON m.id = vm.id
      JOIN usuarios u ON u.id = vm.usuario_id
      WHERE u.estado = 'activo'
      ORDER BY vm.creado_en DESC
      LIMIT $1 OFFSET $2;
      `,
      [limit, offset]
    );

    return rows;
  },


  async update(id, usuario_id, datos) {

    // Antes: trigger "trMascotaAdoptada" comparaba OLD.estado vs NEW.estado
    // automáticamente. Ahora se lee el estado anterior explícitamente aquí.
    const { rows: filasAnteriores } = await pool.query(`SELECT estado FROM mascotas WHERE id = $1;`, [id]);
    const estadoAnterior = filasAnteriores[0]?.estado ?? null;

    const { rows } = await pool.query(
      `
      UPDATE mascotas
      SET
        raza_id = COALESCE($2, raza_id),
        nombre = COALESCE($3, nombre),
        edad = COALESCE($4, edad),
        sexo = COALESCE($5, sexo),
        descripcion = COALESCE($6, descripcion),
        foto_principal = COALESCE($7, foto_principal),
        estado = COALESCE($8, estado),
        latitud = COALESCE($9, latitud),
        longitud = COALESCE($10, longitud),
        salud = COALESCE($11, salud),
        vacunado = COALESCE($12, vacunado)
      WHERE id = $1 
      AND usuario_id = $13
      RETURNING *;
      `,
      [
        id,
        datos.raza_id ? Number(datos.raza_id) : null,
        datos.nombre || null,
        datos.edad != null ? Number(datos.edad) : null,
        datos.sexo || null,
        datos.descripcion || null,
        datos.foto_principal || null,
        datos.estado || null,
        datos.latitud != null ? Number(datos.latitud) : null,
        datos.longitud != null ? Number(datos.longitud) : null,
        datos.salud || null,
        typeof datos.vacunado === 'boolean'
          ? datos.vacunado
          : null,
        usuario_id,
      ]
    );

    const mascota = rows[0] || null;

    if (mascota && mascota.estado === 'adoptada' && estadoAnterior !== 'adoptada') {
      await pool.query(
        `INSERT INTO auditoria_mascotas (mascota_id, accion, detalle) VALUES ($1, 'adoptada', $2);`,
        [mascota.id, `Mascota "${mascota.nombre}" marcada como adoptada`]
      );
    }

    return mascota;
  },


  // esAdmin=true permite borrar sin importar quién sea el dueño (moderación).
  async delete(id, usuario_id, esAdmin = false) {

    const { rows } = esAdmin
      ? await pool.query(`DELETE FROM mascotas WHERE id = $1 RETURNING id;`, [id])
      : await pool.query(
          `
          DELETE FROM mascotas
          WHERE id = $1
          AND usuario_id = $2
          RETURNING id;
          `,
          [id, usuario_id]
        );

    return rows[0] || null;
  },


  async findByEstado(estado, { limit = 10, offset = 0 }) {

    const { rows } = await pool.query(
      `
      SELECT 
        m.*,
        r.nombre AS raza_nombre,
        r.tipo AS tipo_mascota
      FROM mascotas m
      LEFT JOIN razas r ON r.id = m.raza_id
      JOIN usuarios u ON u.id = m.usuario_id
      WHERE m.estado = $1
        AND u.estado = 'activo'
      ORDER BY m.creado_en DESC
      LIMIT $2 OFFSET $3;
      `,
      [estado, limit, offset]
    );

    return rows;
  },


  async countByEstado(estado) {

    const { rows } = await pool.query(
      `
      SELECT COUNT(*)
      FROM mascotas m
      JOIN usuarios u ON u.id = m.usuario_id
      WHERE m.estado = $1
        AND u.estado = 'activo';
      `,
      [estado]
    );

    return Number(rows[0].count);
  },


  async search({ q = '', estado = null, tipo = null, limit = 12, offset = 0 }) {

    const { rows } = await pool.query(
      `
      SELECT
        m.id,
        m.nombre,
        m.edad,
        ${FRAG.edadTexto('m')} AS edad_texto,
        m.estado,
        m.foto_principal,
        m.latitud,
        m.longitud,
        r.nombre AS raza_nombre,
        r.tipo AS tipo_mascota,

        COALESCE(
          per.ciudad,
          ref.ciudad,
          vet.ciudad,
          adm.ciudad
        ) AS ciudad,

        COALESCE(
          per.nombres || COALESCE(' ' || NULLIF(per.apellidos, ''), ''),
          ref.nombre_refugio,
          vet.nombre_veterinaria,
          adm.nombres || COALESCE(' ' || NULLIF(adm.apellidos, ''), '')
        ) AS dueno_nombre,

        u.id AS dueno_id

      FROM mascotas m

      LEFT JOIN razas r 
        ON r.id = m.raza_id

      JOIN usuarios u 
        ON u.id = m.usuario_id

      LEFT JOIN personas per 
        ON per.usuario_id = u.id

      LEFT JOIN refugios ref 
        ON ref.usuario_id = u.id

      LEFT JOIN veterinarias vet 
        ON vet.usuario_id = u.id

      LEFT JOIN admins adm
        ON adm.usuario_id = u.id

      WHERE (
        $1 = '' OR
        m.nombre ILIKE '%' || $1 || '%' OR
        r.nombre ILIKE '%' || $1 || '%' OR
        COALESCE(per.nombres, ref.nombre_refugio, vet.nombre_veterinaria, adm.nombres)
          ILIKE '%' || $1 || '%' OR
        COALESCE(per.ciudad, ref.ciudad, vet.ciudad, adm.ciudad)
          ILIKE '%' || $1 || '%'
      )

      AND ($2::estado_mascota IS NULL OR m.estado = $2::estado_mascota)
      AND ($3::tipo_mascota IS NULL OR r.tipo = $3::tipo_mascota)
      AND u.estado = 'activo'

      ORDER BY m.creado_en DESC

      LIMIT $4 OFFSET $5;
      `,
      [q, estado, tipo, limit, offset]
    );

    return rows;
  },


  async searchCount({ q = '', estado = null, tipo = null }) {

    const { rows } = await pool.query(
      `
      SELECT COUNT(*)
      FROM mascotas m
      LEFT JOIN razas r ON r.id = m.raza_id
      JOIN usuarios u ON u.id = m.usuario_id

      LEFT JOIN personas per 
        ON per.usuario_id = u.id

      LEFT JOIN refugios ref 
        ON ref.usuario_id = u.id

      LEFT JOIN veterinarias vet 
        ON vet.usuario_id = u.id

      LEFT JOIN admins adm
        ON adm.usuario_id = u.id

      WHERE (
        $1 = '' OR
        m.nombre ILIKE '%' || $1 || '%' OR
        r.nombre ILIKE '%' || $1 || '%' OR
        COALESCE(per.nombres, ref.nombre_refugio, vet.nombre_veterinaria, adm.nombres)
          ILIKE '%' || $1 || '%' OR
        COALESCE(per.ciudad, ref.ciudad, vet.ciudad, adm.ciudad)
          ILIKE '%' || $1 || '%'
      )

      AND ($2::estado_mascota IS NULL OR m.estado = $2::estado_mascota)
      AND ($3::tipo_mascota IS NULL OR r.tipo = $3::tipo_mascota)
      AND u.estado = 'activo';
      `,
      [q, estado, tipo]
    );

    return Number(rows[0].count);
  },

};

module.exports = RepositorioMascota;
