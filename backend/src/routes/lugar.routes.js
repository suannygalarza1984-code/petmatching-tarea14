const { Router } = require('express');
const ControladorLugar = require('../controllers/lugar.controller');
const authMiddleware = require('../middlewares/autenticacion.middleware');

const router = Router();

// Consultas de lugares
router.get('/mapa/verificados', ControladorLugar.obtenerLugaresVerificados);
router.get('/',                 ControladorLugar.obtenerLugares);
router.get('/tipo/:tipo',       ControladorLugar.obtenerLugaresPorTipo);
router.get('/:id',              ControladorLugar.obtenerLugarPorId);

// Estas rutas requieren autenticación.
router.post('/',                authMiddleware, ControladorLugar.crearLugar);
router.put('/:id',              authMiddleware, ControladorLugar.actualizarLugar);
router.delete('/:id',           authMiddleware, ControladorLugar.eliminarLugar);

module.exports = router;