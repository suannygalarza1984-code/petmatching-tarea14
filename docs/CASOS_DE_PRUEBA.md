# Casos de prueba de RC-001

Los casos continúan la numeración de la auditoría, que llegó hasta CP-25. Cubren la regla que condiciona el registro de mascotas y las publicaciones a la verificación de la organización.

| Caso | Escenario | Resultado esperado | Prueba automática |
| --- | --- | --- | --- |
| CP-26 | Un refugio sin verificar intenta registrar una mascota | Se rechaza con error 403 y mensaje claro | backend/test/reglas-verificacion.test.js |
| CP-27 | Una veterinaria sin verificar intenta publicar | Se rechaza con error 403 y mensaje claro | backend/test/reglas-verificacion.test.js |
| CP-28 | Un refugio verificado registra una mascota y publica | Se permite ambas operaciones | backend/test/reglas-verificacion.test.js |
| CP-29 | Una persona adoptante o un administrador usa las mismas funciones | No se ve afectado | backend/test/reglas-verificacion.test.js |

## Cómo ejecutarlos

```
cd backend
npm install
npm test
```

## Prueba manual complementaria

1. Registrar un refugio nuevo. Queda sin verificar.
2. Iniciar sesión con ese refugio e intentar registrar una mascota. Debe aparecer el mensaje de que la organización aún no está verificada.
3. Iniciar sesión como administrador y verificar el lugar del refugio.
4. Volver a iniciar sesión con el refugio y registrar la mascota. Debe permitirse.
