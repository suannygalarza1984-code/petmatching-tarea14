const { Router }          = require('express');
const ControladorMatching = require('../controllers/matching.controller');
const verificarAutenticacion = require('../middlewares/autenticacion.middleware');

const enrutador = Router();
enrutador.use(verificarAutenticacion);

// GET  /api/matching/candidatas   → mascotas disponibles para hacer swipe
enrutador.get('/candidatas',   ControladorMatching.obtenerCandidatas);

// GET  /api/matching/mis-matches  → mascotas a las que ya les diste like
enrutador.get('/mis-matches',  ControladorMatching.obtenerMisMatches);

// GET  /api/matching/:id          → ficha completa de una mascota (info + dueño)
enrutador.get('/:id',          ControladorMatching.obtenerDetalle);

// POST /api/matching/:id/like     → dar like (match) a una mascota
enrutador.post('/:id/like',    ControladorMatching.darLike);

// POST /api/matching/:id/dislike  → descartar una mascota
enrutador.post('/:id/dislike', ControladorMatching.darDislike);

module.exports = enrutador;
