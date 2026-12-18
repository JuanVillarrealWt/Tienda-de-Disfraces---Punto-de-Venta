# Disfraces Emily POS

Sistema web **mobile-first** con **Clean Architecture** para el control de alquileres de disfraces, registro de clientes, garantías opcionales, lectura inteligente de chats de WhatsApp/fotos con IA y auditoría financiera.

## Cómo publicar GRATIS para usar desde el Celular y la PC

### 1. Base de Datos Gratis (Neon PostgreSQL)
1. Crea una cuenta gratis en [https://neon.tech](https://neon.tech).
2. Crea un proyecto llamado `disfraces-emily`.
3. Copia el **Connection String** (`postgresql://...`).

### 2. Clave de IA Gratis (Google Gemini)
1. Entra a [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey).
2. Crea una API Key gratuita (`GEMINI_API_KEY`) para que el botón **"Leer chat de WhatsApp o Foto"** funcione.

### 3. Alojamiento Web Gratis (Vercel)
1. Sube este proyecto a un repositorio privado en GitHub.
2. Entra a [https://vercel.com](https://vercel.com) con tu cuenta de GitHub e importa el repositorio.
3. En **Environment Variables** agrega:
   - `DATABASE_URL`: el link de Neon PostgreSQL.
   - `ADMIN_PIN`: el PIN de 4 dígitos para tu mamá (ej. `2026`).
   - `AUTH_SECRET`: cualquier texto largo secreto.
   - `GEMINI_API_KEY`: tu clave de Google AI Studio.
4. En **Build Command** puedes usar: `npx prisma db push && npm run build` (para crear las tablas automáticamente en Neon).
5. ¡Listo! Abre el link `.vercel.app` desde el celular de tu mamá y toca **"Agregar a pantalla de inicio"** para usarlo como una app.

## Desarrollo Local
```bash
cp .env.example .env
npx prisma db push
npm run dev
```
