const { Router } = require('express');

const rutasAutenticacion   = require('./autenticacion.routes');
const rutasHome             = require('./inicio.routes');
const rutasUsuario          = require('./usuario.routes');
const rutasPublicacion      = require('./publicacion.routes');
const rutasMascota          = require('./mascota.routes');
const rutasConversacion     = require('./conversacion.routes');
const rutasLugar            = require('./lugar.routes');
const rutasRaza             = require('./raza.routes');
const rutasAdmin            = require('./admin.routes');
const rutasNotificacion     = require('./notificacion.routes');
const rutasSeguidor         = require('./seguidor.routes');
const rutasMatching         = require('./matching.routes');
const rutasReportes         = require('./reportes.routes');

const enrutador = Router();

enrutador.use('/auth',           rutasAutenticacion);
enrutador.use('/home',           rutasHome);
enrutador.use('/usuarios',       rutasUsuario);
enrutador.use('/publicaciones',  rutasPublicacion);
enrutador.use('/mascotas',       rutasMascota);
enrutador.use('/conversaciones', rutasConversacion);
enrutador.use('/lugares',        rutasLugar);
enrutador.use('/razas',          rutasRaza);
enrutador.use('/administrador',  rutasAdmin);
enrutador.use('/notificaciones', rutasNotificacion);
enrutador.use('/seguidores',     rutasSeguidor);
enrutador.use('/matching',       rutasMatching);
enrutador.use('/reportes',       rutasReportes);

module.exports = enrutador;
