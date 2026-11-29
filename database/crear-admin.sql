-- ═══════════════════════════════════════════════════════════════════
-- Crear un usuario administrador por defecto
-- IMPORTANTE: reemplace los valores de ejemplo antes de ejecutar y no suba credenciales reales a Git.
-- Ejecutar en pgAdmin (Query Tool) contra tu base de datos de PetMatching.
-- ═══════════════════════════════════════════════════════════════════

-- pgcrypto permite generar un hash bcrypt directamente en SQL, compatible
-- con el bcryptjs que usa el backend en Node (mismo formato $2a$/$2b$).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    v_email      VARCHAR := 'admin@ejemplo.com';
    v_contrasena VARCHAR := 'CAMBIAR_ANTES_DE_EJECUTAR';
    v_nombres    VARCHAR := 'Administrador';
    v_apellidos  VARCHAR := 'PetMatching';
    v_usuario_id INTEGER;
BEGIN
    -- Si ya existe una cuenta con ese correo, no hacemos nada.
    IF EXISTS (SELECT 1 FROM usuarios WHERE email = v_email) THEN
        RAISE NOTICE 'Ya existe una cuenta con el correo %. No se creó nada.', v_email;
        RETURN;
    END IF;

    -- Crea el usuario base, ya verificado (un admin creado a mano no
    -- necesita pasar por el link de verificación de correo).
    INSERT INTO usuarios (email, contrasena, tipo_usuario, email_verificado, creado_en)
    VALUES (v_email, crypt(v_contrasena, gen_salt('bf', 10)), 'admin', TRUE, NOW())
    RETURNING id INTO v_usuario_id;

    -- Crea su perfil en la subtabla de administradores.
    INSERT INTO admins (usuario_id, nombres, apellidos, telefono, ciudad, bio)
    VALUES (v_usuario_id, v_nombres, v_apellidos, NULL, NULL, NULL);

    RAISE NOTICE 'Admin creado correctamente: id=%, email=%', v_usuario_id, v_email;
END $$;
