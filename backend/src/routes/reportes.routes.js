const { Router } = require('express');
const ControladorReportes = require('../controllers/reportes.controller');
const verificarAutenticacion = require('../middlewares/autenticacion.middleware');
const verificarAdministrador = require('../middlewares/admin.middleware');

const enrutador = Router();

// Cualquier usuario autenticado puede reportar contenido.
enrutador.post('/', verificarAutenticacion, ControladorReportes.crear);

// Solo administradores pueden ver y resolver reportes.
enrutador.get('/', verificarAutenticacion, verificarAdministrador, ControladorReportes.listar);
enrutador.put('/:id/resolver', verificarAutenticacion, verificarAdministrador, ControladorReportes.resolver);

module.exports = enrutador;
