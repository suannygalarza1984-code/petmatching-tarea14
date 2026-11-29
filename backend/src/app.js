require('dotenv').config();
const express = require('express');
const http    = require('http');
const cors    = require('cors');
const helmet  = require('helmet');
const ruta    = require('path');
const rutas   = require('./routes');
const { limitadorGeneral } = require('./middlewares/rateLimit.middleware');
const inicializarSocketChat = require('./sockets/chat.socket');
const { obtenerOrigenesPermitidos } = require('./config/origenes.config');

const app    = express();
const servidorHttp = http.createServer(app);
const PUERTO = process.env.PORT || 3000;

// Render pone un proxy delante de la app. Sin esto, todos los usuarios compartirían
// la misma IP y el límite de intentos de login/registro sería global.
app.set('trust proxy', 1);

// ── Middlewares globales ──────────────────────────────────────────────────────
// Nota: por defecto, helmet manda "Cross-Origin-Resource-Policy: same-origin",
// lo que hace que el navegador BLOQUEE las imágenes de /uploads cuando se
// cargan desde el Angular (otro origen: localhost:4200 vs localhost:3000).
// Con crossOriginResourcePolicy en "cross-origin" se permite que <img> las
// cargue desde otro origen sin afectar el resto de protecciones de helmet.
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors({
  origin: obtenerOrigenesPermitidos(),
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', limitadorGeneral);

// ── Servir archivos subidos (fotos de perfil, mascotas, publicaciones) ────────
// Accesible en: http://localhost:3000/uploads/<filename>
const carpetaSubidas = ruta.join(__dirname, '../uploads');
app.use('/uploads', express.static(carpetaSubidas));

// ── Rutas API ─────────────────────────────────────────────────────────────────
app.use('/api', rutas);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok' }));

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_, res) => res.status(404).json({ success: false, message: 'Ruta no encontrada' }));

// ── Manejador de errores global ───────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err);
  // Error de multer (archivo demasiado grande, tipo incorrecto, etc.)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'El archivo supera el tamaño máximo (5 MB)' });
  }
  res.status(500).json({ success: false, message: err.message || 'Error interno del servidor' });
});

// ── Crear carpeta uploads si no existe ───────────────────────────────────────
const fs = require('fs');
if (!fs.existsSync(carpetaSubidas)) {
  fs.mkdirSync(carpetaSubidas, { recursive: true });
  console.log('[Uploads] Carpeta creada:', carpetaSubidas);
}

// ── WebSockets (chat en tiempo real) ──────────────────────────────────────────
inicializarSocketChat(servidorHttp, app);

// ── Levantar el servidor ──────────────────────────────────────────────────────
// El schema y los scripts SQL (vistas, funciones, procedimientos, triggers) se
// ejecutan manualmente contra la base de datos. Ver src/schema/schema.sql y
// src/database/ para el orden de ejecución.
servidorHttp.listen(PUERTO, '0.0.0.0', () => {
  console.log(`PetMatching API corriendo en http://localhost:${PUERTO}`);
});
