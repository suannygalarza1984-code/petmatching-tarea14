
-- Este es el ÚNICO archivo que crea las tablas del proyecto.
--
-- Después de este archivo, se ejecuta
--   1. vistas.sql
--   2. funciones.sql
--   3. procedimientos_almacenados.sql
--   4. triggers.sql

--  ENUMS 
CREATE TYPE tipo_usuario AS ENUM (
    'persona',
    'refugio',
    'veterinaria',
    'admin'
);

CREATE TYPE tipo_mascota AS ENUM (
    'perro',
    'gato',
    'otro'
);

CREATE TYPE sexo_mascota AS ENUM (
    'macho',
    'hembra',
    'desconocido'
);

CREATE TYPE estado_mascota AS ENUM (
    'disponible',
    'adoptada',
    'perdida',
    'refugio'
);

CREATE TYPE tipo_lugar AS ENUM (
    'refugio',
    'veterinaria',
    'punto_adopcion',
    'otro'
);

CREATE TYPE tipo_publicacion AS ENUM (
    'adopcion',
    'campana',
    'busqueda'
);

--  TABLA: usuarios 
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL
        CHECK (email LIKE '%@%.%'),
    contrasena VARCHAR(255) NOT NULL
        CHECK (LENGTH(contrasena) >= 6),
    tipo_usuario tipo_usuario NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo'
        CHECK (estado IN ('activo', 'bloqueado')),
    email_verificado BOOLEAN NOT NULL DEFAULT FALSE,
    codigo_verificacion VARCHAR(100), -- token largo para verificación por link (antes: código de 6 dígitos)
    codigo_verificacion_expira TIMESTAMPTZ,
    codigo_recuperacion VARCHAR(10),
    codigo_recuperacion_expira TIMESTAMPTZ,
    -- Bloqueo por intentos fallidos de login (por cuenta, no por IP):
    -- se resetea a 0 con un login correcto.
    intentos_fallidos INTEGER NOT NULL DEFAULT 0,
    bloqueado_hasta TIMESTAMP,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

--  TABLA: personas 
CREATE TABLE personas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER UNIQUE NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100),
    fecha_nacimiento DATE
        CHECK (fecha_nacimiento IS NULL OR fecha_nacimiento <= CURRENT_DATE),
    telefono VARCHAR(20)
        CHECK (telefono IS NULL OR telefono ~ '^[0-9]+$'),
    ciudad VARCHAR(100),
    foto_perfil VARCHAR(500),
    bio TEXT,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: refugios 
CREATE TABLE refugios (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER UNIQUE NOT NULL,
    nombre_refugio VARCHAR(150) NOT NULL,
    ruc VARCHAR(20) UNIQUE
        CHECK (ruc IS NULL OR ruc ~ '^[0-9]+$'),
    telefono VARCHAR(20)
        CHECK (telefono IS NULL OR telefono ~ '^[0-9]+$'),
    direccion_fisica VARCHAR(255),
    ciudad VARCHAR(100),
    descripcion TEXT,
    foto_perfil VARCHAR(500),
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: veterinarias 
CREATE TABLE veterinarias (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER UNIQUE NOT NULL,
    nombre_veterinaria VARCHAR(150) NOT NULL,
    ruc VARCHAR(20) UNIQUE
        CHECK (ruc IS NULL OR ruc ~ '^[0-9]+$'),
    telefono VARCHAR(20)
        CHECK (telefono IS NULL OR telefono ~ '^[0-9]+$'),
    direccion VARCHAR(255),
    ciudad VARCHAR(100),
    servicios TEXT,
    especialidades TEXT,
    foto_perfil VARCHAR(500),
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: admins 
CREATE TABLE admins (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER UNIQUE NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100),
    fecha_nacimiento DATE
        CHECK (fecha_nacimiento IS NULL OR fecha_nacimiento <= CURRENT_DATE),
    telefono VARCHAR(20)
        CHECK (telefono IS NULL OR telefono ~ '^[0-9]+$'),
    ciudad VARCHAR(100),
    foto_perfil VARCHAR(500),
    bio TEXT,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: razas ─
CREATE TABLE razas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL
        CHECK (LENGTH(TRIM(nombre)) > 0),
    tipo tipo_mascota NOT NULL,
    descripcion TEXT
);

--  TABLA: mascotas 
CREATE TABLE mascotas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL,
    raza_id INTEGER NOT NULL,
    nombre VARCHAR(100) NOT NULL
        CHECK (LENGTH(TRIM(nombre)) > 0),
    edad INTEGER
        CHECK (edad IS NULL OR (edad >= 0 AND edad <= 30)),
    sexo sexo_mascota,
    descripcion TEXT,
    foto_principal VARCHAR(500),
    estado estado_mascota,
    latitud NUMERIC(10,8)
        CHECK (latitud IS NULL OR latitud BETWEEN -90 AND 90),
    longitud NUMERIC(11,8)
        CHECK (longitud IS NULL OR longitud BETWEEN -180 AND 180),
    -- Usados en la ficha de detalle del matching
    salud VARCHAR(20)
        CHECK (salud IS NULL OR salud IN ('excelente', 'buena', 'regular', 'mala')),
    -- TRUE = Sí, FALSE = No, NULL = Desconocido
    vacunado BOOLEAN,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (raza_id) REFERENCES razas(id) ON DELETE RESTRICT
);

--  TABLA: publicaciones ─
CREATE TABLE publicaciones (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL,
    tipo tipo_publicacion NOT NULL,
    contenido TEXT,
    imagen VARCHAR(500),
    likes_count INTEGER DEFAULT 0 CHECK (likes_count >= 0),
    comentarios_count INTEGER DEFAULT 0 CHECK (comentarios_count >= 0),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: publicaciones_adopcion 
CREATE TABLE publicaciones_adopcion (
    id SERIAL PRIMARY KEY,
    publicacion_id INTEGER UNIQUE NOT NULL,
    nombre_mascota VARCHAR(100),
    tipo_mascota tipo_mascota,
    edad INTEGER
        CHECK (edad IS NULL OR (edad >= 0 AND edad <= 30)),
    sexo sexo_mascota,
    raza VARCHAR(100),
    descripcion TEXT,
    foto VARCHAR(500),
    FOREIGN KEY (publicacion_id) REFERENCES publicaciones(id) ON DELETE CASCADE
);

--  TABLA: publicaciones_campana ─
CREATE TABLE publicaciones_campana (
    id SERIAL PRIMARY KEY,
    publicacion_id INTEGER UNIQUE NOT NULL,
    titulo_campana VARCHAR(150),
    descripcion TEXT,
    foto VARCHAR(500),
    FOREIGN KEY (publicacion_id) REFERENCES publicaciones(id) ON DELETE CASCADE
);

--  TABLA: publicaciones_busqueda 
CREATE TABLE publicaciones_busqueda (
    id SERIAL PRIMARY KEY,
    publicacion_id INTEGER UNIQUE NOT NULL,
    nombre_mascota VARCHAR(150),
    zona_last_location VARCHAR(150),
    descripcion TEXT,
    foto VARCHAR(500),
    latitud NUMERIC(10,8)
        CHECK (latitud IS NULL OR latitud BETWEEN -90 AND 90),
    longitud NUMERIC(11,8)
        CHECK (longitud IS NULL OR longitud BETWEEN -180 AND 180),
    FOREIGN KEY (publicacion_id) REFERENCES publicaciones(id) ON DELETE CASCADE
);

--  TABLA: comentarios ─
CREATE TABLE comentarios (
    id SERIAL PRIMARY KEY,
    publicacion_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    contenido TEXT NOT NULL CHECK (LENGTH(TRIM(contenido)) > 0),
    -- Si no es NULL, este comentario es una respuesta a otro comentario
    -- (solo un nivel de anidamiento: comentario -> respuestas).
    parent_comentario_id INTEGER,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (publicacion_id) REFERENCES publicaciones(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_comentario_id) REFERENCES comentarios(id) ON DELETE CASCADE
);

--  TABLA: likes ─
CREATE TABLE likes (
    id SERIAL PRIMARY KEY,
    publicacion_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(publicacion_id, usuario_id),
    FOREIGN KEY (publicacion_id) REFERENCES publicaciones(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: comentarios_likes ─
CREATE TABLE comentarios_likes (
    id SERIAL PRIMARY KEY,
    comentario_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(comentario_id, usuario_id),
    FOREIGN KEY (comentario_id) REFERENCES comentarios(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: notificaciones 
CREATE TABLE notificaciones (
    id             SERIAL PRIMARY KEY,
    usuario_id     INTEGER     NOT NULL,
    origen_id      INTEGER,
    tipo           VARCHAR(30) NOT NULL,
    mensaje        TEXT        NOT NULL,
    publicacion_id INTEGER,
    leida          BOOLEAN     DEFAULT FALSE,
    creado_en      TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_tipo_notificacion
        CHECK (tipo IN ('like', 'comentario', 'seguidor', 'adopcion', 'sistema', 'reporte')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (origen_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (publicacion_id) REFERENCES publicaciones(id) ON DELETE CASCADE
);

-- TABLA: conversaciones
CREATE TABLE conversaciones (
    id SERIAL PRIMARY KEY,
    usuario1_id INTEGER NOT NULL,
    usuario2_id INTEGER NOT NULL,
    -- Usuario que inició la conversación
    creado_por INTEGER NOT NULL,
    -- Ocultar la conversación es por-usuario, no borra nada para el otro.
    oculta_para_usuario1 BOOLEAN NOT NULL DEFAULT FALSE,
    oculta_para_usuario2 BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (usuario1_id, usuario2_id),
    CONSTRAINT chk_usuarios_distintos CHECK (usuario1_id < usuario2_id),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario1_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario2_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (creado_por) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: mensajes 
CREATE TABLE mensajes (
    id SERIAL PRIMARY KEY,
    conversacion_id INTEGER NOT NULL,
    -- Quién envió el mensaje (debe ser usuario1 o usuario2)
    usuario_id INTEGER NOT NULL,
    contenido TEXT NOT NULL CHECK (LENGTH(TRIM(contenido)) > 0),
    leido BOOLEAN DEFAULT FALSE,
    editado BOOLEAN NOT NULL DEFAULT FALSE,
    editado_en TIMESTAMP,
    -- Borrado suave: el mensaje deja de mostrarse pero no se pierde el hilo
    -- de la conversación para el otro participante.
    eliminado BOOLEAN NOT NULL DEFAULT FALSE,
    eliminado_en TIMESTAMP,
    -- "Eliminar solo para mí" / "Vaciar chat": oculta el mensaje solo para
    -- ese participante (mismo patrón que oculta_para_usuario1/2 en conversaciones).
    eliminado_para_usuario1 BOOLEAN NOT NULL DEFAULT FALSE,
    eliminado_para_usuario2 BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversacion_id) REFERENCES conversaciones(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: lugares 
CREATE TABLE lugares (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    tipo tipo_lugar NOT NULL,
    latitud NUMERIC(10,8)
        CHECK (latitud IS NULL OR latitud BETWEEN -90 AND 90),
    longitud NUMERIC(11,8)
        CHECK (longitud IS NULL OR longitud BETWEEN -180 AND 180),
    direccion VARCHAR(500),
    telefono VARCHAR(20)
        CHECK (telefono IS NULL OR telefono ~ '^[0-9]+$'),
    email VARCHAR(100) UNIQUE
        CHECK (email IS NULL OR email LIKE '%@%.%'),
    sitio_web VARCHAR(500),
    usuario_id INTEGER,
    verificado BOOLEAN NOT NULL DEFAULT FALSE,
    verificado_en TIMESTAMP,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

--  TABLA: seguidores 
CREATE TABLE seguidores (
    id           SERIAL PRIMARY KEY,
    seguidor_id  INTEGER NOT NULL,
    seguido_id   INTEGER NOT NULL,
    creado_en    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (seguidor_id, seguido_id),
    CONSTRAINT chk_no_autofollow CHECK (seguidor_id <> seguido_id),
    FOREIGN KEY (seguidor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (seguido_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: matches 
CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    mascota_id INTEGER NOT NULL,
    usuario_id INTEGER NOT NULL,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('like', 'dislike')),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (mascota_id, usuario_id),
    FOREIGN KEY (mascota_id) REFERENCES mascotas(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: bloqueos (un usuario bloquea a otro: oculta chat y evita mensajes nuevos)
CREATE TABLE bloqueos (
    id                   SERIAL PRIMARY KEY,
    usuario_bloqueador_id INTEGER NOT NULL,
    usuario_bloqueado_id  INTEGER NOT NULL,
    creado_en            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (usuario_bloqueador_id, usuario_bloqueado_id),
    CONSTRAINT chk_no_autobloqueo CHECK (usuario_bloqueador_id <> usuario_bloqueado_id),
    FOREIGN KEY (usuario_bloqueador_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_bloqueado_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

--  TABLA: reportes (moderación de contenido: publicaciones, comentarios o usuarios)
CREATE TABLE reportes (
    id                  SERIAL PRIMARY KEY,
    usuario_reporta_id  INTEGER NOT NULL,
    tipo_contenido      VARCHAR(20) NOT NULL CHECK (tipo_contenido IN ('publicacion', 'comentario', 'usuario', 'mascota')),
    contenido_id        INTEGER NOT NULL, -- id de la publicación, comentario o usuario reportado
    motivo              VARCHAR(50) NOT NULL, -- ej: 'spam', 'contenido_inapropiado', 'no_es_mascota', 'otro'
    descripcion         TEXT,
    estado              VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'revisado', 'descartado')),
    resuelto_por_admin_id INTEGER,
    resuelto_en         TIMESTAMP,
    creado_en           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_reporta_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (resuelto_por_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

--  TABLA: auditoria_mascotas (registro de creación/adopción de mascotas;
-- antes se llenaba con triggers, ahora la llena el backend directamente)
CREATE TABLE auditoria_mascotas (
    id          SERIAL PRIMARY KEY,
    mascota_id  INTEGER NOT NULL,
    accion      VARCHAR(30) NOT NULL,
    detalle     TEXT,
    creado_en   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

--  TABLA: correos_eliminados ─
-- Cuando un usuario elimina su cuenta, se borra por completo de "usuarios"
-- (y todo lo asociado, en cascada). Guardamos aquí SOLO el correo (nada de
-- datos personales) para: 1) impedir que alguien vuelva a entrar con una
-- sesión vieja de ese correo, y 2) impedir que se registre otra cuenta
-- nueva con ese mismo correo.
CREATE TABLE correos_eliminados (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(100) UNIQUE NOT NULL,
    eliminado_en  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

--  ÍNDICES 
CREATE INDEX idx_matches_usuario         ON matches(usuario_id);
CREATE INDEX idx_matches_mascota         ON matches(mascota_id);
CREATE INDEX idx_conversaciones_usuario1 ON conversaciones(usuario1_id);
CREATE INDEX idx_conversaciones_usuario2 ON conversaciones(usuario2_id);
CREATE INDEX idx_mensajes_conversacion   ON mensajes(conversacion_id);
CREATE INDEX idx_lugares_verificado      ON lugares(verificado);
CREATE INDEX idx_lugares_tipo            ON lugares(tipo);
CREATE INDEX idx_reportes_estado         ON reportes(estado);
CREATE INDEX idx_reportes_contenido      ON reportes(tipo_contenido, contenido_id);
CREATE INDEX idx_bloqueos_bloqueador     ON bloqueos(usuario_bloqueador_id);
CREATE INDEX idx_bloqueos_bloqueado      ON bloqueos(usuario_bloqueado_id);
CREATE INDEX idx_mensajes_no_eliminados  ON mensajes(conversacion_id) WHERE eliminado = FALSE;

