# PetMatching

Red social web y móvil para la adopción responsable de mascotas. Reúne en un solo entorno a refugios, fundaciones, veterinarias y adoptantes, con perfiles, mascotas, publicaciones, mapa, chat en tiempo real y un panel de administración que modera el contenido.

Este repositorio corresponde a la Tarea 14 de Ingeniería de Software II de la Universidad Técnica de Machala y continúa el Plan de Gestión de Configuración de la Tarea 13.

## Funcionalidades

- Registro con verificación de correo e inicio de sesión para persona, refugio, veterinaria y administrador.
- Perfiles y registro de varias mascotas por perfil.
- Matching entre adoptantes y mascotas según afinidad.
- Publicaciones de adopción, campañas y búsqueda de mascotas perdidas.
- Mapa interactivo de refugios, veterinarias y mascotas perdidas.
- Chat en tiempo real, buscador con filtros y notificaciones.
- Panel de administración con usuarios, publicaciones, mascotas, reportes y lugares pendientes.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Frontend | Angular 21, TypeScript, Leaflet, Socket.io cliente |
| Backend | Node.js 18 o superior, Express, Socket.io, JWT |
| Base de datos | PostgreSQL |
| Móvil | Android mediante Capacitor |
| Servicios | Vercel, Render, Supabase y Resend |

## Estructura de carpetas

```
PetMatching/
├── backend/            API en capas: routes, controllers, services, repositories, middlewares y sockets
├── frontend/           Aplicación Angular y proyecto Android de Capacitor
├── database/           Esquema de la base de datos y script del administrador inicial
├── docs/               Documentación del proceso de configuración y pruebas
└── README.md
```

## Cómo ejecutar el proyecto

Backend:

```
cd backend
npm install
cp .env.example .env     # complete los valores reales en su equipo, nunca en Git
npm run dev
```

Frontend:

```
cd frontend
npm install
npm start
```

La base de datos se crea con `database/esquema.sql`. El script `database/crear-admin.sql` trae valores de ejemplo que deben reemplazarse antes de ejecutarlo.

## Control de versiones

El proyecto usa versionado semántico, con una sola versión para web, backend y aplicación móvil. Cada versión liberada tiene una etiqueta vX.Y.Z y se resume en el archivo CHANGELOG.md. El flujo de trabajo en equipo se describe en CONTRIBUTING.md.

## Seguridad

Los archivos .env no se versionan. Si una clave se comparte por error, debe cambiarse de inmediato.

## Equipo

Suanny Nicole Condoy Galarza, Juan Nehemías Díaz Malla, Gislayne Anai Loor Castillo y Gabriel Ricardo Salazar Herrera. Docente: Jimmy Rolando Molina Rios.
