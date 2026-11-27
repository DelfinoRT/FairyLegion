# Copia del perfil oficial del gremio

La portada consulta la copia de `data/guild.json` publicada en la rama `main`
del repositorio público y la copia incluida en el sitio. Muestra la más reciente
que pueda leer. Vuelve a consultar cada cinco minutos mientras está visible y
al regresar a la pestaña. GitHub puede servir una copia en caché durante unos
minutos. Las consultas posteriores al perfil solo necesitan que el flujo suba
el JSON a `main`.
La fecha y los jugadores conectados corresponden a la última consulta realizada,
no a datos en tiempo real. La lista completa de miembros está disponible en el
enlace oficial.

El flujo `.github/workflows/update-guild.yml` consulta el perfil cada seis horas
(00:17, 06:17, 12:17 y 18:17 UTC) y también puede ejecutarse manualmente desde GitHub Actions. Utiliza
una sesión anónima y consulta únicamente datos públicos; no almacena cookies
ni el token temporal. Se identifica como `FairyLegionGuildSnapshot/1.0`.

El actualizador verifica el perfil y todas las páginas de habilidades generales
antes de reemplazar el archivo. Si falla una consulta o la
validación, el flujo conserva la última copia válida. Los errores de conexión,
HTTP 408 y HTTP 5xx se vuelven a intentar hasta dos veces con una sesión nueva.
El motivo del fallo aparece en las anotaciones de la ejecución. Después de 24
horas, la portada marca la copia como desactualizada y remite al perfil oficial.

Por defecto se utiliza `ubuntu-latest`. Si las consultas fallan repetidamente
desde GitHub pero funcionan desde otro equipo, se puede registrar un runner
autohospedado de confianza con acceso autorizado a PAdventures. Asigna una
etiqueta exclusiva al runner y guarda esa etiqueta en la variable de repositorio
`GUILD_REFRESH_RUNNER`. El equipo necesita Bash y Git para publicar.
Prueba la ejecución manual y verifica la fecha de la copia en la portada.

Para probarlo localmente se requiere Node.js 24 o posterior:

```sh
npm ci --prefix tools
node --test tools/update-guild-snapshot.test.cjs
node tools/update-guild-snapshot.cjs
```

El flujo necesita permiso para escribir en la rama predeterminada. Una
protección de rama puede impedir el push. Si cambia el repositorio o la rama
predeterminada, actualiza también la URL pública en `guild-profile.js`.

El `robots.txt` consultado no incluye reglas para este identificador. No se
encontró una política pública específica que autorice o prohíba esta frecuencia.
Si PAdventures establece límites o condiciones, deben
respetarse.
