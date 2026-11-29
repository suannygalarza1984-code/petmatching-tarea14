const { Router } = require('express');
const ControladorConversacion = require('../controllers/conversacion.controller');
const verificarAutenticacion = require('../middlewares/autenticacion.middleware');

const enrutador = Router();
enrutador.use(verificarAutenticacion);

enrutador.get('/',              ControladorConversacion.obtenerMias);
enrutador.post('/directa',      ControladorConversacion.iniciarDirecta);
enrutador.get('/:id',           ControladorConversacion.obtenerPorId);
enrutador.delete('/:id',        ControladorConversacion.eliminar);
enrutador.post('/:id/bloquear', ControladorConversacion.bloquear);
enrutador.post('/:id/vaciar', ControladorConversacion.vaciarChat);
enrutador.post('/bloquear-usuario', ControladorConversacion.bloquearUsuario);
enrutador.post('/desbloquear',  ControladorConversacion.desbloquear);
enrutador.get('/bloqueo-con/:usuarioId', ControladorConversacion.obtenerEstadoBloqueo);

enrutador.get('/:id/mensajes',        ControladorConversacion.obtenerMensajes);
enrutador.post('/:id/mensajes',       ControladorConversacion.enviarMensaje);
enrutador.get('/:id/mensajes/buscar', ControladorConversacion.buscarMensajes);
enrutador.put('/mensajes/:mensajeId',    ControladorConversacion.editarMensaje);
enrutador.delete('/mensajes/:mensajeId', ControladorConversacion.eliminarMensaje);

module.exports = enrutador;
