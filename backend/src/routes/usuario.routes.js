
const { Router } = require('express');
const multer = require('multer');
const ControladorUsuario = require('../controllers/usuario.controller');
const verificarAutenticacion = require('../middlewares/autenticacion.middleware');

const enrutador = Router();

// Protege todas las rutas mediante autenticación.
enrutador.use(verificarAutenticacion);

// La imagen se recibe en memoria y se sube a Supabase Storage desde el controlador.
const almacenamiento = multer.memoryStorage();

// Configuración para validar y procesar las imágenes.
const carga = multer({
  storage: almacenamiento,

  // Limita el tamaño máximo del archivo a 5 MB.
  limits: {
    fileSize: 5 * 1024 * 1024
  },

  // Permite únicamente archivos de tipo imagen.
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes'));
    }
  },
});

// Rutas para la gestión de perfiles de usuario.
enrutador.get('/perfil', ControladorUsuario.obtenerMiPerfil);
enrutador.put('/perfil', ControladorUsuario.actualizarPerfil);
enrutador.put(
  '/perfil/foto',
  carga.single('foto'),
  ControladorUsuario.actualizarFotoPerfil
);
enrutador.get('/buscar', ControladorUsuario.buscar);
enrutador.delete('/mi-cuenta', ControladorUsuario.eliminarCuenta);
enrutador.get('/:id/perfil', ControladorUsuario.obtenerPerfil);

module.exports = enrutador;

