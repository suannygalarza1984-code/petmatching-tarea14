const ServicioReportes = require('../services/reportes.service');

const ControladorReportes = {
  crear: async (req, res) => {
    try {
      const { tipoContenido, contenidoId, motivo, descripcion } = req.body;
      const reporte = await ServicioReportes.crear({
        usuarioReportaId: req.user.id,
        tipoContenido,
        contenidoId,
        motivo,
        descripcion,
      });
      return res.status(201).json({ success: true, reporte });
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ success: false, message: err.message });
    }
  },

  // ── Solo admin ──────────────────────────────────────────────────
  listar: async (req, res) => {
    try {
      const { estado = '', tipoContenido = '', pagina = 1, limite = 20 } = req.query;
      const resultado = await ServicioReportes.listar({
        estado, tipoContenido, pagina: Number(pagina), limite: Number(limite),
      });
      return res.json({ success: true, ...resultado });
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ success: false, message: err.message });
    }
  },

  resolver: async (req, res) => {
    try {
      const { estado, eliminarContenido = false } = req.body;
      const resultado = await ServicioReportes.resolver(req.params.id, {
        estado, adminId: req.user.id, eliminarContenido,
      });
      return res.json({ success: true, reporte: resultado });
    } catch (err) {
      console.error(err);
      return res.status(err.status || 500).json({ success: false, message: err.message });
    }
  },
};

module.exports = ControladorReportes;
