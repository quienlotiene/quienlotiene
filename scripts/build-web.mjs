// Arma la carpeta "www" con la web tal cual, lista para que Capacitor la meta dentro de la app.
// No usa ninguna herramienta de compilación: solo copia los archivos.
import { cpSync, rmSync, mkdirSync } from "node:fs";

rmSync("www", { recursive: true, force: true });
mkdirSync("www");
for (const f of ["index.html", "manifest.webmanifest", "css", "js", "fonts", "icons"]) {
  cpSync(f, `www/${f}`, { recursive: true });
}
console.log("www listo");
