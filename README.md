# Frontend de CracoTech

Este repositorio contiene el portafolio público de CracoTech y el portal web de mantenimiento industrial para Metalúrgica Vera S.A.E. El portal consume la API REST del backend mediante JavaScript fetch.

## Objetivo

Centralizar el acceso a:
- solicitudes de mantenimiento
- órdenes de trabajo
- mantenimientos preventivos
- reportes e indicadores
- formularios de inventario y totales operativos
- paneles y vistas de consulta del área industrial

## Tecnologías

- HTML5
- CSS3
- JavaScript vanilla
- Fetch API
- Servidor estático local para pruebas
- Font Awesome, assets internos y contenido institucional

## Arquitectura

Este repositorio contiene el sitio estático que se publica en GitHub Pages. La interfaz consume la API del backend; no guarda credenciales de base de datos ni implementa permisos de negocio.

```text
frontend/
├── index.html                 # Portafolio público
├── mantenimiento/             # Rutas limpias del portal de mantenimiento
│   ├── index.html              # Inicio del portal
│   ├── formularios/index.html
│   └── ...
├── herramientas/               # Gestión independiente de pedidos de herramientas
│   ├── index.html
│   ├── solicitud-herramientas/
│   ├── reporte-herramientas/
│   └── usuarios/
├── pages_bak/                  # Respaldo de las páginas HTML anteriores (renombrada desde pages/)
├── css/
│   ├── portfolio.css
├── data/
├── img/
│   ├── craco-mark.svg
│   └── cracovec-mark.svg
├── js/
│   ├── api-config.js
│   └── portfolio.js
├── README.md
└── ...
```

## Flujo principal

1. El workflow `.github/workflows/deploy-pages.yml` publica el sitio en GitHub Pages al actualizar `main` o al ejecutarse manualmente desde GitHub Actions.
2. El acceso principal desde la portada es [mantenimiento/](mantenimiento/); sus módulos usan rutas limpias, por ejemplo `/mantenimiento/reportes/`.
3. `pages_bak/` se conserva como respaldo de las páginas anteriores; la navegación principal ya no depende de esa carpeta.
4. La administración de usuarios está disponible únicamente en `/mantenimiento/administrar-usuarios/`; el atajo `Ctrl+Mayús+U` abre esa ruta desde el portal de mantenimiento.
5. [js/api-config.js](js/api-config.js) centraliza la URL base de la API productiva.
6. Herramientas se publica en `/herramientas/` y consume `https://api.cracotech.com/api/herramientas` mediante [js/herramientas-api-config.js](js/herramientas-api-config.js). Su portada agrupa accesos a solicitudes y seguimiento, una vista previa del panel de métricas en iframe y una guía del flujo; el panel completo está en `/herramientas/panel-herramientas/`. La navegación superior enlaza a las secciones de la portada. Sus cuentas y sesión son independientes del portal de mantenimiento.
7. El backend está en el repositorio independiente `upkeepmv_backend` y se actualiza manualmente en AWS Lightsail.

El layout compartido de Mantenimiento, [js/site-layout.js](js/site-layout.js), inserta el selector de contactos de WhatsApp y el footer de contacto y ubicación en sus páginas; sus estilos están en [css/footer-estilo.css](css/footer-estilo.css).

Las fichas FR-172 no se guardan automáticamente. Los cambios se persisten en el servidor solo al enviar el formulario con «Guardar en borrador» o «Finalizar ficha».

## Autenticación

La sesión no se guarda en el backend; se maneja por token JWT enviado desde el frontend y almacenado en sessionStorage, por lo que termina al cerrar la pestaña. El rol se conserva en localStorage para mantener disponibles los accesos de interfaz, pero no concede permisos por sí solo: el backend valida cada operación con el token de sesión. La opción «Recordar usuario» solo conserva el nombre si se marca.

Los componentes del flujo de login del portal están en:
- [js/login-modal.js](js/login-modal.js)
- [js/api-config.js](js/api-config.js)

## Ejecución local

Desde este directorio, inicia el servidor estático local:

```powershell
node .\server.js
```

Ejecuta `node .\server.js` desde este directorio y abre `http://127.0.0.1:5500/mantenimiento/`, `http://127.0.0.1:5500/herramientas/` o `http://127.0.0.1:5500/deposito/`. El servidor sirve los archivos estáticos y reenvía las solicitudes `/api/*` a producción (`https://api.cracotech.com`) por defecto. Para apuntar temporalmente al backend de desarrollo, define `API_TARGET=http://127.0.0.1:3000` y `PROD_ORIGIN=http://127.0.0.1:5500`. Tras cambiar cualquiera de los valores, reinicia `node .\server.js`. No copies credenciales ni archivos `.env` de otros entornos.

En Depósito, el proxy local permite consultar las tablas al iniciar sesión. Cuando apunta a producción, permite las cargas versionadas del inventario (auditor y administrador), crear depósitos y las operaciones de inventario expresamente habilitadas; el backend sigue validando roles y el control de escritura, y las demás escrituras permanecen bloqueadas. Al apuntar `API_TARGET` al backend local de desarrollo, se habilitan las operaciones según los permisos del usuario.

Auditor y administrador pueden consultar `/deposito/auditoria/`. La vista consulta `GET /api/deposito/inventario/auditoria` con filtros opcionales de depósito y código, y páginas de 50 registros. El backend aplica los permisos por rol, devuelve el total de coincidencias y ordena por fecha e ID descendente.

Si ejecutas el `server.js` de la raíz del proyecto, abre `http://127.0.0.1:5600/`; ese servidor también reenvía ambas APIs a producción. Tras cambiar cualquiera de los servidores, reinícialo para que tome la nueva configuración.

## Pruebas locales de Dev (Deposito)

El backend y frontend Dev se ejecutan desde los repositorios hermanos `backend-dev` y `frontend-dev`. Sigue `../backend-dev/README_LOCAL_DEV.md` para instalar MariaDB, preparar el espejo anonimizado y configurar credenciales locales. No uses un `.env` productivo ni conectes estas pruebas a la API de produccion.

Con el backend iniciado en `127.0.0.1:3000`, sirve el frontend con su proxy local desde este directorio:

```powershell
$env:API_TARGET='http://127.0.0.1:3000'
$env:PROD_ORIGIN='http://127.0.0.1:5500'
node .\server.js
```

Abre `http://127.0.0.1:5500/deposito/`. El servidor reenvia `/api/*` al backend local e inyecta la configuracion local de Deposito. Para Inventario libre, Reporte y Auditoria abre `/deposito/inventario-libre/`, `/deposito/reporte-inventario-libre/` y `/deposito/auditoria-inventario-libre/`.

Inventario libre admite el mismo codigo en distintas ubicaciones. En la vista de gestion, los campos se editan con el modal del inventario normal y la cantidad se ajusta con un delta positivo o negativo. Cada deposito conserva una version actual y su historial de Inventario libre; crear un conteo con otro nombre pasa el actual al historial. El bloqueo de escritura usa el permiso existente del deposito. El reporte es de solo lectura y permite exportar a Excel; la auditoria por deposito y version se presenta en filas y muestra altas y modificaciones de articulos con su detalle anterior y nuevo. El proxy por defecto apunta a produccion si no se define `API_TARGET`; configura siempre el destino local antes de iniciar el servidor para las pruebas. No subas secretos, `.env`, dumps o datos de MariaDB al repositorio.

## Publicación

No se publica durante las pruebas locales. Para publicar, sube los cambios revisados a `main` y verifica el workflow de GitHub Pages. Los cambios del backend no se publican con ese workflow: se despliegan manualmente en AWS Lightsail siguiendo la guía del repositorio backend, después de respaldar la base y aplicar las migraciones requeridas.

El frontend es estático y no se ejecuta en PM2 ni en Lightsail. En producción,
el navegador consume la API HTTPS; Nginx recibe esas solicitudes y las reenvía
al backend. Para reiniciar el backend, usa las instrucciones de su README y el
nombre `mvbackend`, no un ID numérico de PM2.

El contacto para reportar vulnerabilidades se publica en [`.well-known/security.txt`](.well-known/security.txt). Renueva su fecha `Expires` antes de que venza.

## Consideraciones

- Este directorio no debería depender de una base de datos ni ejecutar lógica de negocio.
- La UI debe ser responsabilidad del frontend; los permisos, validaciones y datos reales deben resolverse en el backend.
- El contenido y ciertos textos institucionales deben mantenerse actualizados junto con el negocio.

## Estado actual

El frontend se encuentra en una etapa funcional con varias pantallas y módulos reunidos en una sola app estática, pero hay margen para:
- consolidar una estructura más modular
- reducir duplicación entre vistas
- centralizar mejor variables de configuración por entorno
- mejorar documentación técnica y mantenimiento del código

## Mantenimiento

Cuando se modifique la navegación, módulos o formularios del portal, conviene revisar:
- [mantenimiento/](mantenimiento/)
- [pages_bak/](pages_bak/) (respaldo)
- [js/](js/)
- [css/](css/)

Para cambios en el portafolio, revisar [index.html](index.html), [css/portfolio.css](css/portfolio.css) y [js/portfolio.js](js/portfolio.js).

## Autor

Proyecto desarrollado para la operación y gestión interna de mantenimiento industrial.
