const { Server } = require('socket.io');
const { verificarToken } = require('../jwt/jwt');
const { RepositorioConversacion } = require('../repositories/conversacion.repository');
const { obtenerOrigenesPermitidos } = require('../config/origenes.config');

/*
 * Chat en tiempo real con Socket.io.
 *
 * Cada usuario conectado se une a una sala privada `usuario:<id>` y, al
 * abrir una conversación, también a `conversacion:<id>`. Los eventos HTTP
 * (enviar/editar/eliminar mensaje) siguen pasando por los endpoints REST
 * normales (así el historial y la persistencia no dependen del socket);
 * el socket solo se usa para *avisar* a la otra persona en tiempo real,
 * más los eventos que no necesitan persistirse (escribiendo…, en línea).
 */
function inicializarSocketChat(servidorHttp, app) {
  const io = new Server(servidorHttp, {
    cors: {
      origin: obtenerOrigenesPermitidos(),
      credentials: true,
    },
  });

  // Autenticación: el frontend manda el JWT en el handshake (auth.token).
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('No autenticado'));
      const datos = verificarToken(token);
      socket.usuarioId = datos.id;
      next();
    } catch {
      next(new Error('Token inválido'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`usuario:${socket.usuarioId}`);

    socket.on('conversacion:unirse', async (conversacionId) => {
      const esMiembro = await RepositorioConversacion.esParticipante(conversacionId, socket.usuarioId);
      if (!esMiembro) return;
      socket.join(`conversacion:${conversacionId}`);
    });

    socket.on('conversacion:salir', (conversacionId) => {
      socket.leave(`conversacion:${conversacionId}`);
    });

    // "Escribiendo…" — no se persiste, solo se retransmite a la sala.
    socket.on('conversacion:escribiendo', ({ conversacionId, escribiendo }) => {
      socket.to(`conversacion:${conversacionId}`).emit('conversacion:escribiendo', {
        conversacionId,
        usuarioId: socket.usuarioId,
        escribiendo: !!escribiendo,
      });
    });
  });

  // API que usan los controllers para avisar eventos que sí se persistieron
  // vía REST (así el guardado en base de datos no depende de que el socket
  // esté conectado, pero igual se notifica en tiempo real si lo está).
  const socketChat = {
    emitirMensajeNuevo(conversacionId, mensaje) {
      io.to(`conversacion:${conversacionId}`).emit('mensaje:nuevo', mensaje);
    },
    emitirMensajeEditado(conversacionId, mensaje) {
      io.to(`conversacion:${conversacionId}`).emit('mensaje:editado', mensaje);
    },
    emitirMensajeEliminado(conversacionId, mensajeId) {
      io.to(`conversacion:${conversacionId}`).emit('mensaje:eliminado', { id: mensajeId, conversacionId });
    },
  };

  app.set('socketChat', socketChat);
  return io;
}

module.exports = inicializarSocketChat;
