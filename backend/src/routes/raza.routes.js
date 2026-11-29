const { Router } = require('express');
const ControladorRaza = require('../controllers/raza.controller');

const router = Router();

router.get('/',           ControladorRaza.obtenerRazas);
router.get('/tipo/:tipo', ControladorRaza.obtenerRazasPorTipo);
router.get('/:id',        ControladorRaza.obtenerRazaPorId);

module.exports = router;
