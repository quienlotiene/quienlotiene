# Cómo compilar ¿Quién lo tiene? para Android (Capacitor + Codemagic)

La app es la misma web metida dentro de una app de Android. **No tenés que instalar nada en tu compu**: Codemagic hace todo en la nube cuando le avisás. Cada vez que cambies la web, subís los cambios a GitHub y volvés a iniciar la compilación.

> Dato a decidir antes de publicar en Google Play: el identificador de la app es `com.quienlotiene.app`. Una vez publicada **no se puede cambiar**. Si querés otro, decímelo antes y lo cambio en todo el proyecto.

## Antes de la primera compilación
1. **Supabase:** creá el proyecto nuevo y ejecutá `sql/lotenesvos.sql` (pasos en `LEEME.md`).
2. **`js/config.js`:** completá `SUPABASE_URL`, `SUPABASE_KEY` y `WEB_URL`.
   - Si `SUPABASE_URL` y `SUPABASE_KEY` quedan vacíos, la app instalada va a abrir en **modo demo** (datos de ejemplo que no se guardan).
   - `WEB_URL` es la dirección pública de la web en GitHub Pages, con barra final. Dentro de la app instalada, los links de invitación y los de los correos (confirmar cuenta, recuperar contraseña) usan esa dirección.
3. **Publicá la web en GitHub Pages** y cargá esa misma dirección en Supabase: Authentication → URL Configuration (Site URL y Redirect URLs).
4. **Subí la carpeta completa a un repositorio de GitHub**, incluida la carpeta `android/` y el archivo `codemagic.yaml`. No subas `node_modules` (el `.gitignore` ya lo evita).

## APK de prueba (para instalar en tu celular)
1. Entrá a Codemagic con tu cuenta de GitHub → **Add application** → elegí el repositorio → tipo de proyecto **Capacitor** (o el que ofrezca usar `codemagic.yaml`).
2. **Start new build** → branch principal → workflow **Android - APK de prueba**.
3. A los pocos minutos, descargá el `.apk` desde la sección de artefactos de la compilación.
4. Pasalo al celular e instalalo (Android pide permitir "instalar apps de orígenes desconocidos" para ese archivo).

## Publicar en Google Play
1. Creá la cuenta de desarrollador de Google Play (pago único de USD 25) y la app en Play Console.
2. **Creá el keystore** (la llave con la que se firma la app). En una terminal con Java:
   ```
   keytool -genkey -v -keystore quienlotiene.keystore -alias quienlotiene -keyalg RSA -keysize 2048 -validity 10000
   ```
   Guardá el archivo y las contraseñas en un lugar seguro (por ejemplo, copia en tu correo y en un pendrive). Codemagic no permite volver a bajarlo.
3. En Codemagic: **Teams → Code signing identities → Android keystores** → subí el archivo, cargá las contraseñas y el alias, y como **Reference name** poné exactamente `quienlotiene_keystore`.
4. **Start new build** → workflow **Android - AAB firmado para Google Play**.
5. Descargá el `.aab` y subilo en Play Console (empezá por una prueba interna).
6. Más adelante se puede automatizar la subida a Google Play con una cuenta de servicio.

## Cada vez que cambies algo
Cambiás la web, subís a GitHub y en Codemagic iniciás la compilación otra vez. El número de versión sube solo en cada compilación.

## Notas y límites de esta primera versión
- **Fotos:** el botón "Sacar foto" abre la cámara dentro de la app (por eso el permiso de cámara). "Elegir de la galería" usa el selector de fotos del celular.
- **Correos y links de invitación:** abren en el navegador. Si alguien confirma o recupera la cuenta desde el celular, vuelve a la web y después entra a la app. Que el link de invitación abra directo la app instalada requiere "App Links", y queda para más adelante.
- **Sin conexión:** la app necesita internet para mostrar datos (todo vive en Supabase).
- **Iconos y pantalla de inicio:** salen de la carpeta `assets/`. Si los cambiás, corré `npm run iconos` (con las imágenes nuevas) y volvé a subir.

## iOS (más adelante)
Hace falta la cuenta de Apple Developer Program (USD 99 por año). Con Capacitor se agrega con `npx cap add ios` desde una Mac (o desde Codemagic en una máquina Mac) y se firma con certificados que Codemagic puede generar. Todavía no generé esa carpeta: cuando quieras, la armamos aparte.
