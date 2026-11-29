const { Router } = require('express');
const ControladorInicio = require('../controllers/inicio.controller');
const authMiddleware = require('../middlewares/autenticacion.middleware');

const router = Router();

// Obtiene las publicaciones que se muestran en el inicio.
router.get('/feed', authMiddleware, ControladorInicio.obtenerFeed);

module.exports = router;