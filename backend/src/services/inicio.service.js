const ServicioPublicacion = require('./publicacion.service');

// Reutiliza el servicio de publicaciones para obtener el feed principal.
const ServicioInicio = {

  async obtenerFeed({ pagina = 1, limite = 10 }) {
    return ServicioPublicacion.obtenerPublicaciones({ pagina, limite, });
  },
};

module.exports = ServicioInicio;