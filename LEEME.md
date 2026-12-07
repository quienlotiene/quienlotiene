# ¿Quién lo tiene? · LEEME

Web instalable (PWA) en HTML, CSS y JS puros, con Supabase de backend. Sin paso de compilación.

## Probarla ya (modo demo)
Abrí la carpeta con Live Server de VS Code. Con `js/config.js` vacío funciona en modo demo: datos de ejemplo, no guarda nada.

## Ponerla a funcionar de verdad
1. Creá un proyecto **nuevo** en Supabase (aparte de los otros).
2. SQL Editor → pegá todo `sql/lotenesvos.sql` → Run. Crea tablas, reglas de seguridad, pedidos y el bucket privado `fotos`.
   (Si ya habías ejecutado la versión anterior, ejecutá solo `sql/actualizacion-pedidos.sql`.)
3. Authentication → URL Configuration:
   - Site URL: la dirección donde publiques la app (ej. `https://tuusuario.github.io/quienlotiene/`).
   - Redirect URLs: esa misma dirección (y `http://127.0.0.1:5500/` para probar en local).
   Sin esto, los links de confirmar correo y recuperar contraseña no vuelven a la app.
4. Project Settings → API: copiá la URL y la clave pública (anon / publishable) en `js/config.js`, y en `WEB_URL` la dirección pública de la web. Nunca la `service_role`.
5. Subila a GitHub Pages. El service worker (`sw.js`) hace que abra rápido y funcione la cáscara sin conexión.

## Compilar la app de Android
Ver `GUIA-COMPILAR.md` (Capacitor + Codemagic).

## Estructura
- `index.html`, `css/styles.css`: todos los colores salen de variables (`:root` claro, `[data-theme="dark"]` oscuro). La personalización futura solo cambia esos valores.
- `js/app.js`: pantallas y lógica. `js/data.js`: todo el acceso a Supabase. `js/demo.js`: datos de ejemplo.
- `sql/lotenesvos.sql`: base de datos completa.
- `android/`, `capacitor.config.json`, `codemagic.yaml`, `scripts/build-web.mjs`, `assets/`: todo lo necesario para compilar la app de Android.

## Novedades de esta versión
- Pedir algo prestado a varios contactos a la vez; el primero que dice "sí" cierra el pedido; "no" puede llevar una nota.
- "Para recordar" en Inicio (desde 14 días afuera o con la fecha vencida; se cambia en `REMIND_AFTER` de `js/app.js`).
- Carga rápida: varias fotos juntas (elegir o arrastrar) y una pantalla para ponerles nombre.

## Pendiente para más adelante
Muro de pedidos para todos los contactos (reutiliza las tablas `requests` y `request_targets`), recordatorios automáticos por WhatsApp (API oficial), notificaciones push, colores personalizables, planes y límites, vincular personas sin cuenta, iOS.
