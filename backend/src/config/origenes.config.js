// Orígenes que pueden consumir la API: el frontend web (FRONTEND_URL, separable por comas) y la app móvil de Capacitor.
const origenesMoviles = ['http://localhost', 'https://localhost', 'capacitor://localhost'];

function obtenerOrigenesPermitidos() {
  const origenesWeb = (process.env.FRONTEND_URL || 'http://localhost:4200')
    .split(',')
    .map(origen => origen.trim())
    .filter(Boolean);
  return [...origenesWeb, ...origenesMoviles];
}

module.exports = { obtenerOrigenesPermitidos };
