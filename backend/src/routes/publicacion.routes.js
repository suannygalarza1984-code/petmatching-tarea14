const { Router } = require('express');
const multer     = require('multer');
const ControladorPublicacion = require('../controllers/publicacion.controller');
const authMiddleware        = require('../middlewares/autenticacion.middleware');

const router = Router();
router.use(authMiddleware);

// La imagen se recibe en memoria y se sube a Supabase Storage desde el controlador.
const storage = multer.memoryStorage();

// Configuración de Multer para subir imágenes.
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Solo se permiten imágenes'));
  },
});

// Permite recibir la imagen con cualquiera de estos nombres.
const uploadFoto = upload.fields([
  { name: 'foto',   maxCount: 1 },
  { name: 'imagen', maxCount: 1 },
]);

// Feed y filtros
router.get('/mapa/busqueda',                      ControladorPublicacion.obtenerMapaBusqueda);
router.get('/',                                   ControladorPublicacion.obtenerPublicaciones);
router.get('/mis-publicaciones', (req, res, next) => {
  req.params.usuarioId = req.user.id;
  return ControladorPublicacion.obtenerPublicacionesPorUsuario(req, res, next);
});
router.get('/tipo/:tipo',                         ControladorPublicacion.obtenerPublicacionesPorTipo);
router.get('/usuario/:usuarioId',                 ControladorPublicacion.obtenerPublicacionesPorUsuario);

// CRUD
router.post('/',    uploadFoto, ControladorPublicacion.crearPublicacion);
router.get('/:id',  ControladorPublicacion.obtenerPublicacionPorId);
router.put('/:id',  uploadFoto, ControladorPublicacion.actualizarPublicacion);
router.delete('/:id',                             ControladorPublicacion.eliminarPublicacion);

// Likes
router.post('/:id/like',                          ControladorPublicacion.darQuitarLike);

// Comentarios
router.get('/:id/comentarios',                    ControladorPublicacion.obtenerComentarios);
router.post('/:id/comentarios',                   ControladorPublicacion.agregarComentario);
router.delete('/:id/comentarios/:comentarioId',   ControladorPublicacion.eliminarComentario);
router.post('/:id/comentarios/:comentarioId/like', ControladorPublicacion.darQuitarLikeComentario);

module.exports = router;
