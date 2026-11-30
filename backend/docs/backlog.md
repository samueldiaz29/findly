# Backlog y Asignación de Tareas — Findly

Este documento organiza el backlog técnico del proyecto para **Samuel**, **Allison** y **Jorge** en entorno local (SQL Server + Flyway, Backend .NET 10 con ADO.NET y Frontend React), vinculando cada tarea con las **Reglas de Negocio (`RN`)** e **Historias de Usuario (`HU`)** donde debe aplicarse.

---

## 1. Dónde se aplica cada Regla de Negocio e Historia de Usuario

Antes de tocar código, revisa este mapa rápido para saber en qué capas y tareas se exige cada regla e historia:

| Código | Qué define | Dónde debe tenerse presente (Capas y Tareas) |
| :--- | :--- | :--- |
| **RN-01** | Roles y acceso (`Invitado`, `Cliente`, `Admin`) mediante `usuarios`, `roles` y `usuario_detalle` | **BD:** `CORE-1`, `CORE-2`<br>**Backend:** `ALL-BE-1` a `ALL-BE-3`, `SAM-BE-3`/`SAM-BE-4`, `JOR-BE-2` a `JOR-BE-5`<br>**Frontend:** `ALL-FE-2`, `SAM-FE-1`/`SAM-FE-2`, `JOR-FE-1` a `JOR-FE-3` |
| **RN-02** | Estados del objeto (`Perdido`, `Reservado`, `Entregado`, `Eliminado`) | **BD:** `CORE-1`, `CORE-3`<br>**Backend:** `SAM-BE-1` a `SAM-BE-4`, `JOR-BE-1` a `JOR-BE-5`<br>**Frontend:** `SAM-FE-1`/`SAM-FE-2`, `JOR-FE-1` a `JOR-FE-3` |
| **RN-03** | Reserva y liberación automática a las 24 horas (en UTC) | **BD:** `CORE-3` (`FechaReserva`, `FechaExpiracionReserva`, `ReservadoPorUsuarioId`)<br>**Backend:** `JOR-BE-1`, `JOR-BE-2` (y `SAM-BE-4` al consultar disponibilidad)<br>**Frontend:** `SAM-FE-1`, `JOR-FE-1` |
| **RN-04** | Entrega (`Entregado`) y borrado lógico (`Eliminado` sin borrar fila en BD) | **BD:** `CORE-3`<br>**Backend:** `SAM-BE-4` (excluir `Eliminado`/`Entregado` en vista pública), `JOR-BE-3` a `JOR-BE-5`<br>**Frontend:** `JOR-FE-2`, `JOR-FE-3` |
| **RN-05** | Entorno local y secretos en `.env` (fuera de Git) | **Infra / Config:** `CORE-5`, `CORE-6` y ejecución diaria de todos en `feature/samuel`, `feature/allison`, `feature/jorge` |
| **HU-01** | Iniciar sesión y acceder según rol | **Backend:** `ALL-BE-1` a `ALL-BE-3`<br>**Frontend:** `ALL-FE-1`, `ALL-FE-2` |
| **HU-02** | Registrar un objeto perdido (`Admin`) | **BD:** `CORE-1`, `CORE-3`<br>**Backend:** `SAM-BE-1`, `SAM-BE-2`, `SAM-BE-3`<br>**Frontend:** `SAM-FE-2` |
| **HU-03** | Visualizar objetos perdidos (`Invitado`, `Cliente`, `Admin`) con filtros | **Backend:** `SAM-BE-1`, `SAM-BE-2`, `SAM-BE-4` (respetando `JOR-BE-1` si había reserva vencida)<br>**Frontend:** `SAM-FE-1` |
| **HU-04** | Reservar un objeto por 24 horas (`Cliente`) | **BD:** `CORE-3`<br>**Backend:** `JOR-BE-1`, `JOR-BE-2`<br>**Frontend:** `JOR-FE-1` |
| **HU-05** | Registrar la entrega de un objeto (`Admin`) | **BD:** `CORE-3`<br>**Backend:** `JOR-BE-3`<br>**Frontend:** `JOR-FE-2` |
| **HU-06** | Visualizar objetos entregados (`Admin`) | **Backend:** `JOR-BE-4`<br>**Frontend:** `JOR-FE-2` |
| **HU-07** | Eliminar lógicamente un objeto (`Admin`) | **Backend:** `JOR-BE-5`<br>**Frontend:** `JOR-FE-3` |

---

## 2. Fase 0: Base Común (Prioridad Máxima)

Se completa y se integra a `main` antes de avanzar con los módulos verticales. Todos hacen `git pull origin main` al cerrar esta etapa.

| ID | Capa | Responsable | Rama | Tareas / Alcance | RN / HU asociadas |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CORE-1** | `BD` | **Allison** | `feature/allison` | Crear `V1__create_catalogs.sql` (`roles`, `objeto_categoria`, `objeto_estado` con `Perdido`, `Entregado`, `Reservado`, `Eliminado` y categorías iniciales). | RN-01, RN-02, HU-02, HU-03 |
| **CORE-2** | `BD` | **Allison** | `feature/allison` | Crear `V2__create_users_and_roles.sql` (`usuarios` y tabla intermedia `usuario_detalle`). | RN-01, HU-01 |
| **CORE-3** | `BD` | **Samuel** | `feature/samuel` | Crear `V3__create_objeto_table.sql` (tabla `objeto` con FKs y campos de reserva de 24h y entrega). | RN-02, RN-03, RN-04, HU-02, HU-04, HU-05 |
| **CORE-4** | `BD` | **Jorge** | `feature/jorge` | Crear `V4__seed_test_data.sql` (usuarios de prueba `Admin`/`Cliente`, asignaciones en `usuario_detalle` y objetos de ejemplo en local). | RN-01, RN-05 |
| **CORE-5** | `BE` | **Samuel** | `feature/samuel` | Configurar estructura base en .NET (`Repositories/`, `Services/`, `DTOs/`, `Controllers/`, políticas CORS para React local y manejo global de errores). | RN-05 |
| **CORE-6** | `FE` | **Jorge** | `feature/jorge` | Configurar estructura base en React (rutas, cliente HTTP apuntando a `http://localhost:5212`, layout principal y estado base de sesión/rol). | RN-01, RN-05 |

---

## 3. Backlog por Integrante (Módulos Verticales)

### Allison (`feature/allison`) — Módulo: Autenticación, Usuarios y Roles (`usuario_detalle`)
- **ALL-BE-1:** Implementar `UsuarioRepository` con ADO.NET (consultas parametrizadas con `JOIN` entre `usuarios`, `usuario_detalle` y `roles`). *(RN-01, HU-01)*
- **ALL-BE-2:** Implementar endpoints `POST /api/auth/register` (asigna rol `Cliente` en `usuario_detalle`) y `POST /api/auth/login` (generación de JWT con claims de usuario y roles). *(RN-01, HU-01)*
- **ALL-BE-3:** Configurar políticas de autorización en .NET (`[Authorize(Roles = "Admin")]`, `[Authorize(Roles = "Cliente")]`). *(RN-01, HU-01)*
- **ALL-FE-1:** Diseñar y maquetar vistas de **Login** y **Registro** (diseño UI pendiente). *(HU-01)*
- **ALL-FE-2:** Implementar contexto de autenticación en React (guardar token/rol, proteger rutas de `Admin` y `Cliente`, permitir navegación libre como `Invitado`). *(RN-01, HU-01)*

### Samuel (`feature/samuel`) — Módulo: Catálogos, Registro y Visualización de Objetos Perdidos
- **SAM-BE-1:** Implementar `CatalogoRepository` y endpoint `GET /api/catalogos` (devuelve `objeto_categoria` y `objeto_estado`). *(RN-02, HU-02, HU-03)*
- **SAM-BE-2:** Implementar `ObjetoRepository` con ADO.NET (métodos de inserción y consulta con filtros por categoría, estado y texto). *(RN-02, HU-03, HU-02)*
- **SAM-BE-3:** Implementar `POST /api/objetos` (solo `Admin`): registra un objeto nuevo con estado inicial `Perdido`. *(RN-01, RN-02, HU-02)*
- **SAM-BE-4:** Implementar `GET /api/objetos` (público: `Admin`, `Cliente`, `Invitado`): lista objetos perdidos disponibles (excluyendo `Eliminado` y `Entregado` en la vista pública). *(RN-01, RN-02, RN-04, HU-03)*
- **SAM-FE-1:** Diseñar y maquetar la vista principal de **Catálogo de Objetos Perdidos** con barra de búsqueda y filtro por categorías (vista compartida para `Invitado`, `Cliente` y `Admin`). *(RN-01, RN-02, HU-03)*
- **SAM-FE-2:** Diseñar y maquetar el formulario/modal de **Registrar Objeto Perdido** (exclusivo para `Admin`). *(RN-01, HU-02)*

### Jorge (`feature/jorge`) — Módulo: Reservas (Regla 24h), Entregas e Historial
- **JOR-BE-1:** Implementar lógica de **desbloqueo de 24 horas** en `ObjetoRepository` / `ObjetoService` (libera a `Perdido` cualquier objeto `Reservado` cuya `FechaExpiracionReserva` en UTC haya vencido). *(RN-02, RN-03, HU-03, HU-04)*
- **JOR-BE-2:** Implementar `POST /api/objetos/{id}/reservar` (solo `Cliente`): valida disponibilidad, cambia estado a `Reservado`, guarda `ReservadoPorUsuarioId` y fija expiración a `+24 horas` (UTC). *(RN-01, RN-02, RN-03, HU-04)*
- **JOR-BE-3:** Implementar `POST /api/objetos/{id}/entregar` (solo `Admin`): cambia estado a `Entregado` y registra datos del receptor y fecha. *(RN-01, RN-02, RN-04, HU-05)*
- **JOR-BE-4:** Implementar `GET /api/objetos/entregados` (solo `Admin`): lista historial completo de objetos entregados (excluyendo `Eliminado`). *(RN-01, RN-02, RN-04, HU-06)*
- **JOR-BE-5:** Implementar `DELETE /api/objetos/{id}` (solo `Admin`): borrado lógico cambiando estado a `Eliminado`. *(RN-01, RN-02, RN-04, HU-07)*
- **JOR-FE-1:** Diseñar y maquetar flujo de **Reservar Objeto