# RC-001: verificación de organizaciones

Solicitud de cambio correctiva de prioridad alta. Origen: defecto D-04 y condición de liberación CL-01 de la auditoría de PetMatching.

## Problema

El ERS dice que solo una organización verificada por un administrador puede publicar y registrar mascotas. En el código, la verificación solo decidía si el lugar aparecía en el mapa, así que un refugio sin verificar podía registrar mascotas y publicar.

## Cambio realizado

| Elemento | Cambio |
| --- | --- |
| backend/src/utils/reglas-verificacion.js | Regla pura que decide si un usuario puede operar según su tipo y su verificación |
| backend/src/repositories/lugar.repository.js | Consulta estadoVerificacionPorUsuario con el tipo del usuario y si tiene un lugar verificado |
| backend/src/services/mascota.service.js | Comprueba la regla antes de crear una mascota |
| backend/src/services/publicacion.service.js | Comprueba la regla antes de crear una publicación |

## Comportamiento

| Tipo de usuario | Lugar verificado | Resultado |
| --- | --- | --- |
| persona | no aplica | Permitido |
| admin | no aplica | Permitido |
| refugio | sí | Permitido |
| refugio | no | Error 403 con mensaje claro |
| veterinaria | sí | Permitido |
| veterinaria | no | Error 403 con mensaje claro |

## Efecto en la versión

Es una corrección, por lo que la versión pasa de 1.0.0 a 1.0.1. No cambia el esquema de la base de datos, porque el campo verificado de la tabla lugares ya existía.

## Pruebas

Los casos CP-26 a CP-29 de docs/CASOS_DE_PRUEBA.md cubren esta regla. Las pruebas automáticas están en backend/test.
