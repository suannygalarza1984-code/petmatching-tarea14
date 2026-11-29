const ServicioAutenticacion = require('../services/autenticacion.service');

const ControladorAutenticacion = {

  iniciarSesion: async (req, res) => {
    try {
      const resultado = await ServicioAutenticacion.iniciarSesion(req.body);
      return res.json(resultado);
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ mensaje: err.message, codigo: err.codigo });
    }
  },

  registrar: async (req, res) => {
    try {
      const resultado = await ServicioAutenticacion.registrar(req.body);
      return res.status(201).json(resultado);
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ mensaje: err.message, codigo: err.codigo });
    }
  },

  verificarPorToken: async (req, res) => {
    try {
      // Acepta el token/email por query (link del correo) o por body (por si el
      // frontend prefiere hacer la llamada desde una pantalla en vez del link directo).
      const datos = { email: req.query.email ?? req.body.email, token: req.query.token ?? req.body.token };
      const resultado = await ServicioAutenticacion.verificarPorToken(datos);
      return res.json(resultado);
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ mensaje: err.message, codigo: err.codigo });
    }
  },

  reenviarLinkVerificacion: async (req, res) => {
    try {
      const resultado = await ServicioAutenticacion.reenviarLinkVerificacion(req.body);
      return res.json(resultado);
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ mensaje: err.message });
    }
  },

  solicitarRecuperacion: async (req, res) => {
    try {
      const resultado = await ServicioAutenticacion.solicitarRecuperacion(req.body);
      return res.json(resultado);
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ mensaje: err.message });
    }
  },

  restablecerContrasena: async (req, res) => {
    try {
      const resultado = await ServicioAutenticacion.restablecerContrasena(req.body);
      return res.json(resultado);
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ mensaje: err.message });
    }
  },
};

module.exports = ControladorAutenticacion;