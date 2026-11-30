# Reglas de Negocio e Historias de Usuario — Findly

Este documento reúne las reglas de negocio del sistema y las historias de usuario con sus criterios de aceptación para guiar el desarrollo en entorno local.

---

## 1. Reglas de Negocio

### RN-01 — Roles y niveles de acceso
* **Invitado:** Solo puede consultar el catálogo de objetos disponibles (`Perdido`). No puede reservar, registrar objetos, registrar entregas ni eliminar registros.
* **Cliente:** Puede consultar objetos disponibles (`Perdido`) y reservar un objeto disponible bajo la regla de 24 horas. No puede registrar objetos, registrar entregas, ver historial de entregados ni eliminar objetos.
* **Admin:** Puede registrar objetos perdidos, consultar objetos disponibles, registrar entregas, ver el historial de objetos entregados y realizar eliminación lógica (`Eliminado`). Los roles se gestionan mediante la relación entre `usuarios` y `roles` a través de la tabla intermedia `usuario_detalle`.

### RN-02 — Estados de un objeto
Todo objeto pasa por los estados definidos en `objeto_estado`:
* **`Perdido`:** Disponible para reserva o entrega. Todo objeto nuevo inicia en este estado.
* **`Reservado`:** Bloqueado temporalmente por un `Cliente` durante un máximo de **24 horas**.
* **`Entregado`:** Entregado a quien corresponde. Aparece en el historial de entregados para `Admin` y ya no está disponible para nuevas reservas.
* **`Eliminado`:** Eliminado de forma lógica por un `Admin`. Se conserva en la base de datos como historial/auditoría, pero no aparece en las vistas operativas normales.

### RN-03 — Reserva y liberación automática a las 24 horas
* Un `Cliente` solo puede reservar un objeto que esté en estado **`Perdido`** (o cuya reserva anterior de 24 horas ya haya vencido).
* Al reservar, el objeto pasa a **`Reservado`**, se asocia al usuario que reservó y se fija su vencimiento a **+24 horas**.
* Si pasan **24 horas** desde la reserva y el objeto no fue marcado como `Entregado`, la reserva expira y el objeto vuelve a **`Perdido`** para que otro cliente pueda reservarlo.
* La liberación de reservas vencidas debe evaluarse al consultar/reservar el objeto y/o mediante un proceso en segundo plano, usando siempre fechas en **UTC** para evitar problemas de zona horaria.

### RN-04 — Registro de entrega y eliminación lógica
* Un `Admin` puede marcar como **`Entregado`** un objeto que esté en estado `Perdido` o `Reservado` (dentro de su vigencia).
* Un `Admin` puede pasar un objeto a **`Eliminado`** (borrado lógico). Un objeto `Eliminado` no debe mostrarse en el catálogo público ni en reservas ni en el listado normal de entregados.

### RN-05 — Trabajo en local y datos sensibles
* En esta etapa todo corre en local (SQL Server en Docker + Flyway, backend en .NET con ADO.NET y frontend en React).
* El archivo `.env` con credenciales y cadenas de conexión es local por integrante y nunca se sube a GitHub.

---

## 2. Historias de Usuario

### HU-01 — Iniciar sesión y acceder según rol
**Como** usuario registrado (`Cliente` o `Admin`),  
**quiero** iniciar sesión en el sistema,  
**para** acceder a las funciones y vistas permitidas para mi rol.

**Criterios de aceptación:**
* Al ingresar credenciales válidas, el sistema identifica al usuario y sus roles asociados en `usuario_detalle`.
* Si el rol es `Cliente`, accede a las opciones de consulta y reserva.
* Si el rol es `Admin`, accede a registro de objetos, entregas, historial de entregados y eliminación lógica.
* Si las credenciales son inválidas, se muestra un mensaje de error claro sin exponer datos sensibles.

---

### HU-02 — Registrar un objeto perdido (`Admin`)
**Como** `Admin`,  
**quiero** registrar un objeto perdido con su categoría y datos básicos,  
**para** que quede disponible en el sistema para su búsqueda y reclamo.

**Criterios de aceptación:**
* Solo un usuario con rol `Admin` puede registrar objetos.
* El objeto se guarda en `objeto` con una categoría válida de `objeto_categoria` y estado inicial `Perdido`.
* Si faltan datos obligatorios o la categoría no existe, se rechaza el registro con un mensaje claro.

---

### HU-03 — Visualizar objetos perdidos (`Invitado`, `Cliente`, `Admin`)
**Como** `Invitado`, `Cliente` o `Admin`,  
**quiero** ver la lista de objetos perdidos disponibles y filtrar por categoría o búsqueda,  
**para** identificar si un objeto coincide con lo que busco o gestiono.

**Criterios de aceptación:**
* La consulta está disponible sin necesidad de iniciar sesión (`Invitado`) y también para `Cliente` y `Admin`.
* Permite filtrar por categoría y buscar por texto.
* Muestra únicamente objetos disponibles (`Perdido`, incluyendo los que ya cumplieron 24 horas de reserva vencida) y excluye `Entregado` y `Eliminado`.

---

### HU-04 — Reservar un objeto por 24 horas (`Cliente`)
**Como** `Cliente`,  
**quiero** reservar un objeto disponible por 24 horas,  
**para** tener tiempo de acudir a recogerlo sin que otro usuario lo ocupe mientras tanto.

**Criterios de aceptación:**
* Solo un usuario autenticado con rol `Cliente` puede reservar.
* Si el objeto está en `Perdido`, cambia a `Reservado`, registra quién lo reservó y fija su expiración a 24 horas.
* Si el objeto ya está `Reservado` y aún no vencen las 24 horas, se bloquea una nueva reserva y se informa que ya está reservado.
* Si ya pasaron 24 horas desde la reserva sin entrega, el objeto se libera a `Perdido` y puede reservarse nuevamente.

---

### HU-05 — Registrar la entrega de un objeto (`Admin`)
**Como** `Admin`,  
**quiero** registrar la entrega de un objeto,  
**para** dejar constancia de que volvió a su dueño y sacarlo de los objetos pendientes.

**Criterios de aceptación:**
* Solo un usuario con rol `Admin` puede registrar entregas.
* Cambia el estado del objeto a `Entregado` y guarda la fecha y datos de entrega correspondientes.
* Un objeto `Entregado` deja de aparecer como disponible para reservar.

---

### HU-06 — Visualizar objetos entregados (`Admin`)
**Como** `Admin`,  
**quiero** consultar el historial de objetos entregados,  
**para** llevar control de las entregas realizadas.

**Criterios de aceptación:**
* Solo un usuario con rol `Admin` puede acceder a este listado.
* Muestra los objetos en estado `Entregado` (excluyendo los que tengan estado `Eliminado`).

---

### HU-07 — Eliminar lógicamente un objeto (`Admin`)
**Como** `Admin`,  
**quiero** eliminar lógicamente un objeto del sistema,  
**para** retirar registros inválidos o duplicados sin perder la trazabilidad en la base de datos.

**Criterios de aceptación:**
* Solo un usuario con rol `Admin` puede ejecutar la eliminación lógica.
* El registro no se borra físicamente de la tabla `objeto`; su estado cambia a `Eliminado`.
* El objeto deja de mostrarse en el catálogo de objetos perdidos, reservas y vistas operativas normales.