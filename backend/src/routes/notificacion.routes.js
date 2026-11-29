const { Router }              = require('express');
const ControladorNotificacion = require('../controllers/notificacion.controller');
const verificarAutenticacion  = require('../middlewares/autenticacion.middleware');

const enrutador = Router();
enrutador.use(verificarAutenticacion); // todas las rutas requieren JWT

// GET  /api/notificaciones          → mis notificaciones (paginadas)
enrutador.get('/',                      ControladorNotificacion.obtenerMias);

// GET  /api/notificaciones/contador  → cuántas sin leer (para el badge)
enrutador.get('/contador',              ControladorNotificacion.obtenerContador);

// PATCH /api/notificaciones/leer-todas → marcar todas como leídas
enrutador.patch('/leer-todas',          ControladorNotificacion.marcarTodasLeidas);

// PATCH /api/notificaciones/:id/leer  → marcar una como leída
enrutador.patch('/:id/leer',            ControladorNotificacion.marcarLeida);

// DELETE /api/notificaciones/:id      → eliminar una notificación
enrutador.delete('/:id',                ControladorNotificacion.eliminar);

module.exports = enrutador;
