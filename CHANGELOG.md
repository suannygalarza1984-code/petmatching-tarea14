# Registro de cambios

Todos los cambios relevantes de PetMatching se documentan en este archivo. El formato sigue Keep a Changelog y el proyecto usa versionado semántico.

## [1.0.1] - 2026-11-29

### Corregido
- La verificación de organizaciones ahora condiciona el registro de mascotas y las publicaciones. Un refugio o una veterinaria sin verificar recibe un error 403 con un mensaje claro. Cierra el defecto D-04 y la condición CL-01 de la auditoría. Incidencia #1.

### Agregado
- Pruebas unitarias del backend con el ejecutor integrado de Node y flujo de integración continua en GitHub Actions. Incidencia #5.
- Archivo backend/.env.example, guía CONTRIBUTING.md y plantillas de pull request e incidencias. Incidencia #4.
- Casos de prueba CP-26 a CP-29, matriz de trazabilidad y procedimiento de entregas en la carpeta docs. Incidencia #6.

### Cambiado
- La versión del frontend pasa de 0.0.0 a 1.0.1 y se alinea con la del backend.
- El script database/crear-admin.sql ya no trae credenciales reales.

### Pospuesto y rechazado
- Notificaciones en tiempo real y configurables, incidencia #2, pospuesta para la versión 1.1.0.
- Pagos y donaciones en línea, incidencia #3, rechazada por estar fuera del alcance del ERS.

## [1.0.0] - 2026-10-08

### Agregado
- Versión inicial de PetMatching con registro y verificación de correo, perfiles y mascotas, matching, publicaciones, mapa, chat en tiempo real, notificaciones, panel de administración y versión móvil para Android.

[1.0.1]: https://github.com/suannygalarza1984-code/petmatching-tarea14/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/suannygalarza1984-code/petmatching-tarea14/releases/tag/v1.0.0
