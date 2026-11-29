const conexionBaseDatos = require('../data/db');
const FRAG = require('./_sql-fragments');

const RepositorioAutenticacion = {

  buscarPorCorreo: async (email) => {
    const { rows } = await conexionBaseDatos.query(`SELECT id, email, contrasena, tipo_usuario, estado, creado_en,
       email_verificado, codigo_verificacion, codigo_verificacion_expira,
       codigo_recuperacion, codigo_recuperacion_expira,
       intentos_fallidos, bloqueado_hasta
FROM usuarios
WHERE email = $1;`, [email]);
    return rows[0] || null;
  },

  // ── Bloqueo por intentos fallidos de inicio de sesión (por cuenta, no
  // por IP): tras 5 contraseñas incorrectas seguidas, esa cuenta puntual
  // queda bloqueada 15 minutos. Un login correcto resetea el contador.
  registrarIntentoFallido: async (usuario_id) => {
    const { rows } = await conexionBaseDatos.query(
      `UPDATE usuarios
       SET intentos_fallidos = intentos_fallidos + 1,
           bloqueado_hasta = CASE
             WHEN intentos_fallidos + 1 >= 5 THEN NOW() + INTERVAL '15 minutes'
             ELSE bloqueado_hasta
           END
       WHERE id = $1
       RETURNING intentos_fallidos, bloqueado_hasta;`,
      [usuario_id]
    );
    return rows[0];
  },

  resetearIntentosFallidos: async (usuario_id) => {
    await conexionBaseDatos.query(
      `UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1;`,
      [usuario_id]
    );
  },

  buscarPorId: async (id) => {
    const { rows } = await conexionBaseDatos.query(`SELECT id, email, tipo_usuario, estado, creado_en
FROM usuarios
WHERE id = $1;`, [id]);
    return rows[0] || null;
  },

  // ── Verificación de correo ──────────────────────────────────────
  guardarCodigoVerificacion: async (usuario_id, codigo, expira) => {
    await conexionBaseDatos.query(
      `UPDATE usuarios SET codigo_verificacion = $2, codigo_verificacion_expira = $3 WHERE id = $1;`,
      [usuario_id, codigo, expira]
    );
  },

  marcarCorreoVerificado: async (usuario_id) => {
    await conexionBaseDatos.query(
      `UPDATE usuarios
       SET email_verificado = TRUE, codigo_verificacion = NULL, codigo_verificacion_expira = NULL
       WHERE id = $1;`,
      [usuario_id]
    );
  },

  // ── Recuperación de contraseña ──────────────────────────────────
  guardarCodigoRecuperacion: async (usuario_id, codigo, expira) => {
    await conexionBaseDatos.query(
      `UPDATE usuarios SET codigo_recuperacion = $2, codigo_recuperacion_expira = $3 WHERE id = $1;`,
      [usuario_id, codigo, expira]
    );
  },

  actualizarContrasena: async (usuario_id, hashContrasena) => {
    await conexionBaseDatos.query(
      `UPDATE usuarios
       SET contrasena = $2, codigo_recuperacion = NULL, codigo_recuperacion_expira = NULL
       WHERE id = $1;`,
      [usuario_id, hashContrasena]
    );
  },

  // Obtiene el nombre, la foto y la biografía del usuario.
  obtenerPerfilInicioSesion: async (id) => {
    const { rows } = await conexionBaseDatos.query(`SELECT
    vp.usuario_id AS id,
    vp.email,
    vp.tipo_usuario,
    vp.nombre_principal || COALESCE(' ' || NULLIF(vp.apellidos, ''), '') AS nombre,
    vp.foto_perfil,
    vp.bio
FROM ${FRAG.PERFILES} vp
WHERE vp.usuario_id = $1;`, [id]);
    return rows[0] || null;
  },

  /*
   * Reemplaza al procedimiento almacenado "spRegistrarUsuario": crea el
   * usuario y su fila en la subtabla correspondiente (personas/refugios/
   * veterinarias/admins) dentro de una sola transacción explícita en JS.
   * Si algo falla a mitad de camino, se hace ROLLBACK y no queda un
   * usuario huérfano sin perfil — el mismo comportamiento de antes, pero
   * la lógica ahora vive en el backend en vez de en PL/pgSQL.
   */
  registrarUsuarioConSubtabla: async ({ email, contrasenaHash, tipoUsuario, datosSubtabla }) => {
    const cliente = await conexionBaseDatos.connect();
    try {
      await cliente.query('BEGIN');

      const { rows: filasUsuario } = await cliente.query(
        `INSERT INTO usuarios (email, contrasena, tipo_usuario, creado_en)
VALUES ($1, $2, $3, NOW())
RETURNING id, email, tipo_usuario, creado_en;`,
        [email, contrasenaHash, tipoUsuario]
      );
      const usuario = filasUsuario[0];

      const inserts = {
        persona: () => cliente.query(
          `INSERT INTO personas (usuario_id, nombres, apellidos, fecha_nacimiento, telefono, ciudad)
VALUES ($1, $2, $3, $4, $5, $6);`,
          [usuario.id, datosSubtabla.nombres, datosSubtabla.apellidos, datosSubtabla.fecha_nacimiento, datosSubtabla.telefono, datosSubtabla.ciudad]
        ),
        refugio: () => cliente.query(
          `INSERT INTO refugios (usuario_id, nombre_refugio, ruc, telefono, direccion_fisica, ciudad)
VALUES ($1, $2, $3, $4, $5, $6);`,
          [usuario.id, datosSubtabla.nombre_refugio, datosSubtabla.ruc, datosSubtabla.telefono, datosSubtabla.direccion_fisica, datosSubtabla.ciudad]
        ),
        veterinaria: () => cliente.query(
          `INSERT INTO veterinarias (usuario_id, nombre_veterinaria, ruc, telefono, direccion, ciudad, servicios)
VALUES ($1, $2, $3, $4, $5, $6, $7);`,
          [usuario.id, datosSubtabla.nombre_veterinaria, datosSubtabla.ruc, datosSubtabla.telefono, datosSubtabla.direccion, datosSubtabla.ciudad, datosSubtabla.servicios]
        ),
        admin: () => cliente.query(
          `INSERT INTO admins (usuario_id, nombres, apellidos, telefono, ciudad, bio)
VALUES ($1, $2, $3, $4, $5, $6);`,
          [usuario.id, datosSubtabla.nombres, datosSubtabla.apellidos, datosSubtabla.telefono, datosSubtabla.ciudad, datosSubtabla.bio]
        ),
      };

      const insertarSubtabla = inserts[tipoUsuario];
      if (!insertarSubtabla) throw { status: 400, message: 'Tipo de usuario no válido' };

      await insertarSubtabla();
      await cliente.query('COMMIT');

      return usuario;
    } catch (error) {
      await cliente.query('ROLLBACK');
      throw error;
    } finally {
      cliente.release();
    }
  },
};

module.exports = RepositorioAutenticacion;
