const { Router }          = require('express');
const ControladorSeguidor = require('../controllers/seguidor.controller');
const verificarAutenticacion = require('../middlewares/autenticacion.middleware');

const enrutador = Router();
enrutador.use(verificarAutenticacion);

// POST   /api/seguidores/:id/seguir        → seguir a un usuario
enrutador.post('/:id/seguir',      ControladorSeguidor.seguir);

// DELETE /api/seguidores/:id/seguir        → dejar de seguir
enrutador.delete('/:id/seguir',    ControladorSeguidor.dejarDeSeguir);

// GET    /api/seguidores/:id/estado        → ¿yo lo sigo? + conteos
enrutador.get('/:id/estado',       ControladorSeguidor.obtenerEstado);

// GET    /api/seguidores/:id/seguidores    → lista de seguidores de ese usuario
enrutador.get('/:id/seguidores',   ControladorSeguidor.obtenerSeguidores);

// GET    /api/seguidores/:id/siguiendo     → lista de a quiénes sigue ese usuario
enrutador.get('/:id/siguiendo',    ControladorSeguidor.obtenerSiguiendo);

module.exports = enrutador;
