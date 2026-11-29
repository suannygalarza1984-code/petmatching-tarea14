const pool = require('../data/db');

const RepositorioRaza = {
  obtenerTodas: async () => {
    const { rows } = await pool.query(`SELECT * FROM razas ORDER BY nombre ASC;`);
    return rows;
  },

  obtenerPorId: async (id) => {
    const { rows } = await pool.query(`SELECT * FROM razas WHERE id = $1;`, [id]);
    return rows[0] || null;
  },

  obtenerPorTipo: async (tipo) => {
    const { rows } = await pool.query(`SELECT * FROM razas
       WHERE tipo = $1
       ORDER BY nombre ASC;`, [tipo]);
    return rows;
  },

  crear: async ({ nombre, tipo, descripcion }) => {
    const { rows } = await pool.query(`INSERT INTO razas (nombre, tipo, descripcion)
       VALUES ($1, $2, $3) RETURNING *;`,
      [nombre, tipo, descripcion || null]);
    return rows[0];
  },

  // Busca una raza por nombre (sin importar mayúsculas/minúsculas) y, si no
  // existe, la crea. Esto es lo que permite que el usuario escriba la raza
  // en una caja de texto en vez de elegirla de un combobox: la raza queda
  // igual guardada en el catálogo, así que el matching por raza_id sigue
  // funcionando exactamente igual que antes.
  //
  // Nota: razas.nombre es UNIQUE a nivel de toda la tabla (no por tipo), por
  // eso primero buscamos solo por nombre. Si dos usuarios escriben la misma
  // raza casi al mismo tiempo puede haber una carrera al insertar; el
  // ON CONFLICT + segunda búsqueda cubre ese caso.
  obtenerOCrearPorNombre: async ({ nombre, tipo }) => {
    const nombreLimpio = nombre.trim();

    const existente = await pool.query(
      `SELECT * FROM razas WHERE LOWER(nombre) = LOWER($1) LIMIT 1;`,
      [nombreLimpio]
    );
    if (existente.rows[0]) return existente.rows[0];

    const insertada = await pool.query(
      `INSERT INTO razas (nombre, tipo)
       VALUES ($1, $2)
       ON CONFLICT (nombre) DO NOTHING
       RETURNING *;`,
      [nombreLimpio, tipo]
    );
    if (insertada.rows[0]) return insertada.rows[0];

    // Otro request insertó la misma raza justo antes; la buscamos de nuevo.
    const { rows } = await pool.query(
      `SELECT * FROM razas WHERE LOWER(nombre) = LOWER($1) LIMIT 1;`,
      [nombreLimpio]
    );
    return rows[0];
  },
};

module.exports = RepositorioRaza;
