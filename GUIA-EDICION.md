# Guía para editar el sitio de la SRC

Esta guía es para la mesa directiva. **No necesitas saber programar.**
Todo lo que se ve en el sitio (noticias, robots, competencias, textos de las páginas) se cambia desde un
panel de edición en el navegador.

> Si algo de esta guía no coincide con lo que ves, avísale a quien administra el sitio
> (ver [Bitácora de accesos](README.md#bitácora-de-accesos)).

---

## 1. Antes de empezar (solo la primera vez)

Necesitas:

1. **Una computadora.** El panel funciona en celular, pero es incómodo; usa una laptop o PC.
2. **Una cuenta de GitHub** con verificación en dos pasos (2FA). GitHub es donde se guarda el sitio.
   - Créala en https://github.com/signup con tu correo (puede ser el de CETYS).
   - Activa la verificación en dos pasos: *Settings → Password and authentication → Two-factor authentication*.
     Guarda los códigos de recuperación en un lugar seguro.
3. **Una invitación a la organización `Sociedad-de-Robotica-CETYS`.** Pídela a un owner (mentor, presidencia o vicepresidencia).
   Te llega por correo: **acéptala en menos de 7 días** o caduca.

## 2. Entrar al panel

1. Abre **https://srcetystj.com/admin/**
   (antes del lanzamiento, en diciembre de 2026: la dirección `…workers.dev/admin/` que aparece en el README)
2. Presiona **Iniciar sesión con GitHub**.
3. La primera vez, GitHub te pregunta si autorizas la aplicación del panel: presiona **Authorize**.
4. Verás el panel con las secciones a la izquierda.

![Captura: pantalla de inicio del panel](docs/capturas/panel-inicio.png)
*(Captura pendiente: se agregará cuando el sitio esté publicado.)*

## 3. Cómo está organizado el panel

| Sección | Qué hay ahí |
|---|---|
| **Noticias** | Las noticias del equipo. |
| **Robots** | Una ficha por robot: fotos, especificaciones, categoría. |
| **Competencias y resultados** | Un torneo por entrada, con sus resultados. **De aquí salen solos** los logros de cada robot y las cifras del inicio. |
| **Empresas patrocinadoras** | Una entrada por empresa, con su logo y su nivel. |
| **Consejo (por periodo)** | Una entrada por año (ej. 2026-2027) con los integrantes de la mesa. |
| **Mentores** | La lista de mentores. |
| **Páginas del sitio** | Los textos de Inicio, Nosotros, Únete, Patrocinadores, Contacto y de los listados. |
| **Configuración general** | Correo, redes sociales, aviso superior y pie de página. |
| **Niveles de patrocinio** | Los niveles (ej. Oro, Plata) y sus beneficios. |
| **Categorías (avanzado)** | Minisumo, Seguidor de línea, etc. Agrega una solo si no existe. |

## 4. Cómo se publica un cambio

Nada se publica al guardar. Cada cambio pasa por tres estados:

1. **Borrador:** guardas tu trabajo. Nadie lo ve todavía.
2. **En revisión:** le avisas a otra persona de la mesa para que lo revise.
3. **Listo para publicar:** ya está revisado.

Para publicar: abre la entrada y presiona **Publicar → Publicar ahora**. El sitio se actualiza en **2 a 5 minutos**.

### Ver cómo quedará (vista previa)

Después de guardar un borrador, espera 2 o 3 minutos y aparecerá el botón **Ver vista previa** arriba.
Ábrelo: es el sitio con tu cambio, todavía sin publicar.

- La vista previa tiene un **banner rojo "Sitio de prueba"**. Es normal.
- Si el banner dice **"Esto detendrá la publicación"**, ábrelo: dice exactamente qué entrada y qué campo
  hay que corregir. **Corrígelo antes de publicar**; si no, el sitio no se actualizará.

## 5. Agregar una noticia

1. Ve a **Noticias** y presiona **＋ Noticia**.
2. Llena:
   - **Título.** La dirección web de la noticia se crea con el primer título que guardes.
   - **Fecha de publicación** (ya viene con la fecha de hoy).
   - **Resumen:** 1 o 2 frases. Es lo que aparece en la lista y al compartir en WhatsApp o Instagram.
   - **Imagen de portada** (opcional) y **Describe la portada** (ver [Fotos](#7-fotos)).
   - **Texto de la noticia.** Puedes usar negritas, listas y enlaces. Las fotos no van aquí, sino en **Fotos**.
3. (Opcional) Abre **Inglés** y escribe el título y el texto en inglés. Si no lo haces, la versión en inglés
   del sitio mostrará la noticia en español con un aviso. **Es válido no traducir.**
4. Presiona **Guardar**. Revisa la vista previa y luego **Publicar → Publicar ahora**.

## 6. Agregar un robot

1. Ve a **Robots** y presiona **＋ Robot**.
2. Llena:
   - **Nombre del robot.** La dirección web se crea con el primer nombre que guardes. Puedes corregir el
     nombre después; la dirección no cambia.
   - **Categorías en las que compite** (elige de la lista).
   - **Estado:** Activo, En desarrollo o Retirado.
   - **Año en que se construyó.**
   - **Mostrar en el inicio:** actívalo para que aparezca en la página principal.
   - **Resumen** (1 o 2 frases) y, si quieres, **Historia y descripción**.
   - **Foto principal** (horizontal) y **Describe la foto principal**.
   - **Especificaciones clave:** peso, dimensiones, controlador… (se escriben igual en ambos idiomas).
3. Guarda, revisa la vista previa y **publica**.

**Los logros del robot NO se escriben aquí.** Se calculan solos desde las competencias:

1. **Primero publica el robot** (si está en borrador, todavía no aparece en las listas para elegir).
2. Ve a **Competencias y resultados**, abre el torneo y en **Resultados** agrega una fila:
   categoría, robot, lugar.
3. Publica la competencia. La ficha del robot mostrará el logro.

**Los robots no se borran.** Si uno ya no compite, cambia su **Estado** a **Retirado**.

## 7. Fotos

- **Formatos:** JPG, PNG o WebP. **No HEIC** (el formato de algunas fotos de iPhone). Si tu foto es HEIC,
  ábrela y expórtala como JPG, o en el iPhone ve a *Ajustes → Cámara → Formatos → Más compatible*.
- **Tamaño:** sube la foto tal cual, aunque pese mucho: el panel la reduce sola antes de subirla.
- **Describe cada foto.** El campo "Describe la foto" es obligatorio. Lo leen las personas que usan lector de
  pantalla y aparece si la imagen no carga. Escribe lo que se ve, por ejemplo:
  *"Tres integrantes de la SRC sostienen el trofeo de primer lugar en RoboGames"*.
- **Para cambiar una foto,** ábrela dentro de la entrada y elige otra.
- ⚠️ **No borres ni reemplaces archivos desde la sección "Medios".** Si otra entrada usaba ese archivo, el sitio
  dejará de publicarse hasta que alguien lo arregle.
- **Fotos de personas:** solo con su permiso. Las fotos quedan guardadas en un repositorio público de GitHub.

## 8. Contenido de EJEMPLO

El sitio vino con textos y fotos de muestra marcados como **EJEMPLO** (por ejemplo, el robot "[EJEMPLO] Titán").
Sirven para ver cómo se llena cada sección. **No se publican.**

- ✅ Para agregar algo real, **crea una entrada nueva** con el botón **＋**.
- ❌ **No dupliques ni edites un EJEMPLO** para convertirlo en real: su dirección web empieza con
  "ejemplo-" para siempre y el sitio se negará a publicarlo.
- Las **páginas** marcadas como EJEMPLO (Inicio y Patrocinadores) sí se editan: reemplaza los textos que dicen [EJEMPLO] y
  apaga **Contenido de EJEMPLO**.

## 9. Qué se puede borrar

| Sección | ¿Se borra? | Qué hacer en su lugar |
|---|---|---|
| Noticias | Sí. **Ojo:** borrar es inmediato y no pasa por revisión. | — |
| Robots | No | Estado → **Retirado** |
| Competencias | No | Corrige los datos |
| Empresas patrocinadoras | No | Apaga **¿Patrocina actualmente?** (pasa a "Nos han apoyado") |
| Consejo | No | Los periodos anteriores se muestran solos como "Consejos anteriores" |
| Páginas y Configuración | No | Edita sus textos |

## 10. Cosas que se actualizan solas

- **Cifras del inicio** (años compitiendo, torneos, podios): salen de Competencias.
- **Logros destacados:** primero las competencias marcadas como **Logro destacado**; si son menos de 3, se completan con los podios más recientes.
- **Aviso "Registro abierto hasta…":** aparece mientras la convocatoria de **Únete** está abierta y
  desaparece sola al pasar la fecha de cierre.
- **Consejo actual:** el periodo más reciente publicado.

## 11. "Publiqué y no cambió"

1. **Espera 5 minutos** y recarga la página con Ctrl + F5 (o Cmd + Shift + R en Mac).
2. Abre la **vista previa** de esa entrada: si el banner rojo dice **"Esto detendrá la publicación"**,
   corrige lo que indica y vuelve a publicar.
3. Busca el aviso **"La publicación del sitio falló"** en GitHub: repositorio
   https://github.com/Sociedad-de-Robotica-CETYS/sitio-web, pestaña **Issues**. Dice en español qué hay que
   corregir. Les llega por correo a los responsables de avisos y a quien presionó "Publicar". El aviso se cierra
   solo cuando la siguiente publicación sale bien.
4. Si nada de lo anterior funciona, escribe a un owner (ver la bitácora de accesos). **El sitio sigue
   funcionando** con la versión anterior mientras tanto.

## 12. Relevo anual de la mesa directiva

La mesa saliente y la entrante hacen esto juntas:

1. [ ] Cada integrante nuevo crea su cuenta de GitHub con 2FA (sección 1).
2. [ ] Un owner los invita a la organización `Sociedad-de-Robotica-CETYS`, equipo **Mesa directiva**. Aceptan en menos de 7 días.
3. [ ] Cada uno entra al panel una vez para comprobar que puede editar.
4. [ ] En **Consejo (por periodo)**, crean el periodo nuevo (ej. 2027-2028) con los integrantes y lo publican.
   Desde ese momento es el "consejo actual".
5. [ ] Revisan **Mentores**.
6. [ ] Un owner quita del equipo a quienes salen. **Siempre debe haber al menos dos owners**, en GitHub y en Cloudflare.
7. [ ] **Entregan el doc privado del Drive de la SRC** con las credenciales de GitHub y de Cloudflare y los
   códigos de recuperación del 2FA. La mesa entrante:
   - [ ] confirma que puede entrar a cada cuenta con esos datos;
   - [ ] cambia las contraseñas de las cuentas compartidas y genera códigos de recuperación nuevos;
   - [ ] actualiza el doc y revisa quién tiene acceso a él en el Drive.
   **Ese doc nunca se sube al repositorio ni se comparte por chat.**
8. [ ] En Cloudflare (*Manage Account → Members*), un Super Administrator agrega a los owners nuevos y quita a
   quienes salen.
9. [ ] En GitHub, *Settings → Secrets and variables → Actions → Variables*, actualizan **RESPONSABLES_AVISOS**
   con los usuarios de GitHub de los nuevos responsables.
10. [ ] Actualizan la **bitácora de accesos** del README.
11. [ ] Revisan si toca renovar el dominio srcetystj.com.

---

*Última actualización de esta guía: octubre de 2026.*
