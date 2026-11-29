
const { Router } = require('express');
const ControladorAdministrador = require('../controllers/admin.controller');
const verificarAutenticacion = require('../middlewares/autenticacion.middleware');
const verificarAdministrador = require('../middlewares/admin.middleware');

const enrutador = Router();

// Protege las rutas mediante autenticación y rol de administrador.
enrutador.use(verificarAutenticacion, verificarAdministrador);

// Perfil del administrador.
enrutador.get('/perfil', ControladorAdministrador.obtenerMiPerfil);
enrutador.put('/perfil', ControladorAdministrador.actualizarMiPerfil);

// Creación de administradores.
enrutador.post('/administradores', ControladorAdministrador.crearAdministrador);

// Estadísticas del sistema.
enrutador.get('/estadisticas', ControladorAdministrador.obtenerEstadisticas);
enrutador.get('/estadisticas/usuarios-por-tipo', ControladorAdministrador.obtenerUsuariosPorTipo);
enrutador.get('/estadisticas/publicaciones-por-mes', ControladorAdministrador.obtenerPublicacionesPorMes);
enrutador.get('/estadisticas/mascotas-por-estado', ControladorAdministrador.obtenerMascotasPorEstado);
enrutador.get('/estadisticas/mejores-refugios', ControladorAdministrador.obtenerMejoresRefugios);
enrutador.get('/estadisticas/crecimiento-usuarios', ControladorAdministrador.obtenerCrecimientoUsuarios);

// Gestión de usuarios.
enrutador.get('/usuarios', ControladorAdministrador.obtenerUsuarios);
enrutador.get('/usuarios/:id', ControladorAdministrador.obtenerUsuarioPorId);
enrutador.put('/usuarios/:id/bloquear', ControladorAdministrador.bloquearUsuario);
enrutador.put('/usuarios/:id/desbloquear', ControladorAdministrador.desbloquearUsuario);
enrutador.delete('/usuarios/:id', ControladorAdministrador.eliminarUsuario);

// Gestión de publicaciones.
enrutador.get('/publicaciones', ControladorAdministrador.obtenerPublicaciones);
enrutador.delete('/publicaciones/:id', ControladorAdministrador.eliminarPublicacion);

// Gestión de mascotas.
enrutador.get('/mascotas', ControladorAdministrador.obtenerMascotas);
enrutador.delete('/mascotas/:id', ControladorAdministrador.eliminarMascota);

// Gestión de reportes.
enrutador.get('/reportes', ControladorAdministrador.obtenerReportes);
enrutador.put('/reportes/:id/estado', ControladorAdministrador.actualizarEstadoReporte);
enrutador.delete('/reportes/:id/publicacion', ControladorAdministrador.eliminarPublicacionReportada);

// Gestion de lugares pendientes de validacion.
enrutador.get('/lugares/pendientes', ControladorAdministrador.obtenerLugaresPendientes);
enrutador.put('/lugares/:id/verificar', ControladorAdministrador.verificarLugar);
enrutador.delete('/lugares/:id/rechazar', ControladorAdministrador.rechazarLugar);

module.exports = enrutador;

