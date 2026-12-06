# Procedimiento de versiones y entregas

Resume cómo se libera una versión de PetMatching.

## Pasos

1. Congelación. Se declaran las solicitudes aprobadas que entran y se crea la rama release/X.Y.Z.
2. Preparación. Se actualiza la versión en backend/package.json y frontend/package.json con npm version, sin crear etiqueta, y se redacta la entrada de CHANGELOG.md.
3. Verificación. Se ejecuta npm test en el backend y se confirma que el frontend compile.
4. Revisión. Se abre un pull request de la rama release hacia main, que revisa una persona distinta del autor.
5. Etiquetado. Tras integrar, se crea la etiqueta vX.Y.Z sobre main y se publica la Release en GitHub con las notas de la versión.
6. Despliegue. Si hay cambios de base de datos, se aplican primero en Supabase. Luego se despliega el backend en Render y la web en Vercel.

## Criterio de versión

| Cambio | Parte que sube | Ejemplo |
| --- | --- | --- |
| Corrección o mejora sin funciones nuevas | Z | 1.0.0 a 1.0.1 |
| Función nueva compatible | Y | 1.0.1 a 1.1.0 |
| Cambio incompatible | X | 1.x a 2.0.0 |

## Reversión

Si una versión falla, se vuelve a la etiqueta anterior y se redespliega. Las etiquetas no se mueven ni se borran.
