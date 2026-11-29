# PetMatch móvil (Android con Capacitor)

La app móvil es el mismo frontend Angular dentro de un contenedor nativo. Todo el código de `src/` se reutiliza y usa **los mismos servicios que la web**:

| Servicio | Para qué | Dónde |
|---|---|---|
| Backend (API + chat en tiempo real) | Express + Socket.io | Render |
| Base de datos | PostgreSQL | Supabase |
| Fotos (perfil, mascotas, publicaciones) | Supabase Storage (bucket público) | Supabase |
| Correos (verificación, recuperación) | API de Resend | Resend |
| Web | Angular | Vercel |

La URL de la API ya está configurada en `src/environments/environment.prod.ts` y `environment.movil.ts`
(`https://petmatching-uozs.onrender.com/api`). Si tu servicio de Render cambia de URL, cámbiala en esos dos archivos.

## Requisitos
- Node 20+ y Android Studio (SDK 36 instalado desde el SDK Manager)
- Internet en el celular o emulador (la app habla con la nube, ya no hace falta estar en la misma red Wi-Fi que tu PC)

## Compilar y ejecutar
```
cd frontend
npm install
npm run movil:produccion   # compila con la API de Render (HTTPS) y sincroniza con Android
npm run movil:abrir        # abre Android Studio → Run ▶ en el celular/emulador
```
Cada vez que cambies código de Angular, vuelve a ejecutar `npm run movil:produccion`.

## Ícono y pantalla de carga
El ícono de la app (patitas sobre fondo naranja) y la pantalla de carga ya están generados a partir de `public/logo.png`
y viven en `android/app/src/main/res/` (`mipmap-*` para el ícono, `drawable*/splash.png` para la pantalla de carga).
Para usar otro logo: en Android Studio, clic derecho sobre la carpeta `app` → **New → Image Asset** → elige tu imagen
(idealmente 1024×1024 px) y pulsa **Next → Finish**. Si el ícono viejo sigue apareciendo en el celular, desinstala la app y vuelve a instalarla.

## Generar el APK
En Android Studio: Build → Build Bundle(s) / APK(s) → Build APK(s).

## Probar contra tu PC (opcional)
1. Pon en `src/environments/environment.movil.ts` la IP de tu PC: `apiUrl: 'http://TU_IP:3000/api'`
   (en el emulador de Android Studio: `http://10.0.2.2:3000/api`).
2. `npm run movil:build` y luego `npm run movil:abrir`.
3. Permite el puerto 3000 en el firewall de Windows para la red privada.

## Notas
- **Primer arranque lento:** el plan gratuito de Render duerme el servidor tras 15 minutos sin uso y puede tardar cerca de un minuto en despertar. La app espera hasta 90 segundos antes de mostrar un error; si tarda, es normal en la primera petición.
- **CORS:** el backend ya acepta los orígenes de la app (`http://localhost`, `https://localhost`, `capacitor://localhost`) además de `FRONTEND_URL` (tu dominio de Vercel). `FRONTEND_URL` puede llevar varios dominios separados por comas, sin `/` al final.
- **Fotos:** las nuevas se guardan en Supabase Storage con URL `https://...supabase.co/...`. El interceptor `urlsArchivos` solo reescribe las que apuntan a `/uploads/` del backend, así que no toca las de Supabase.
- **Correo:** el enlace de verificación abre la versión web (`FRONTEND_URL`), no la app. Con `onboarding@resend.dev` Resend solo entrega al correo de tu cuenta de Resend; para enviar a cualquier usuario verifica un dominio en Resend y cambia `RESEND_FROM` en Render.
- El botón atrás del sistema navega hacia atrás y sale de la app solo desde Inicio o Login.

## Web (Vercel)
Root Directory `frontend`, Build Command `npm run build`, Output Directory `dist/frontend/browser`. El archivo `vercel.json` ya incluye la regla para que las rutas de Angular no den 404 al refrescar.

## Backend (Render)
Root Directory `backend`, Build Command `npm install`, Start Command `npm start`. Variables de entorno: ver `backend/.env.example`.
