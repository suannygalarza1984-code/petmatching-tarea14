# Guía de contribución

Este documento resume cómo trabaja el equipo con Git y GitHub. Aplica el Plan de Gestión de Configuración de la Tarea 13.

## Ramas

| Tipo | Formato | Ejemplo |
| --- | --- | --- |
| Corrección | fix/RC-NNN-descripcion | fix/RC-001-verificacion-organizaciones |
| Funcionalidad | feat/RC-NNN-descripcion | feat/RC-002-notificaciones |
| Documentación | docs/RC-NNN-descripcion | docs/RC-004-flujo-colaborativo |
| Pruebas | test/RC-NNN-descripcion | test/RC-005-pruebas-unitarias |
| Entrega | release/X.Y.Z | release/1.0.1 |

La rama main contiene solo código revisado. Nadie escribe directamente en main.

## Solicitudes de cambio

Todo cambio nace de una incidencia de GitHub con el número RC-NNN, que registra el gestor de configuración. La decisión del comité de control de cambios queda como comentario de la incidencia.

## Mensajes de confirmación

Formato: RC-NNN: verbo en infinitivo y descripción.

Ejemplo: RC-001: validar verificación al publicar

## Pull requests

1. El pull request cita la incidencia con Closes #N o Relates to #N.
2. Lo revisa una persona distinta del autor, que deja una aprobación o pide cambios.
3. Las pruebas automáticas deben pasar.
4. Se integra con la opción Squash and merge o Create a merge commit, según lo decida el revisor.
5. La rama de trabajo se borra al integrar.

## Versiones y entregas

El proyecto usa versionado semántico X.Y.Z. Una corrección sube Z, una funcionalidad compatible sube Y y un cambio incompatible sube X. Cada entrega tiene una rama release, una etiqueta vX.Y.Z, una entrada en CHANGELOG.md y una publicación Release en GitHub.

## Secretos

Nunca se suben contraseñas, claves de API ni archivos .env. Para conocer las variables necesarias, use backend/.env.example.
