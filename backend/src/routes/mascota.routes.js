const { Router } = require('express');
const multer = require('multer');
const ControladorMascota = require('../controllers/mascota.controller');
const authMiddleware = require('../middlewares/autenticacion.middleware');

const router = Router();
router.use(authMiddleware);

// La imagen se recibe en memoria y se sube a Supabase Storage desde el controlador.
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes'));
    }
  },
});

// Rutas de mascotas.
router.get('/',  ControladorMascota.obtenerMascotas);
router.post('/', upload.single('foto_principal'),
ControladorMascota.crearMascota);

router.get('/mis-mascotas', ControladorMascota.obtenerMisMascotas);
router.get('/mias', ControladorMascota.obtenerMisMascotas);
router.get('/buscar', ControladorMascota.buscarMascotas);
router.get('/estado/:estado', ControladorMascota.obtenerMascotasPorEstado);
router.get('/usuario/:usuarioId', ControladorMascota.obtenerMascotasPorUsuario);
router.get('/:id', ControladorMascota.obtenerMascotaPorId);
router.patch('/:id/estado', ControladorMascota.actualizarEstadoMascota);
router.put('/:id', upload.single('foto_principal'), ControladorMascota.actualizarMascota);
router.delete('/:id', ControladorMascota.eliminarMascota);

module.exports = router;