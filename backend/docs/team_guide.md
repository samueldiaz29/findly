# Guía Oficial de Arquitectura, Decisiones Técnicas y Backlog — Findly

Este documento centraliza todas las decisiones técnicas, configuración de entornos (Linux/Windows), reglas de negocio, estructura de base de datos y el plan de trabajo unificado para los **3 integrantes** del equipo: **Samuel, Allison y Jorge**.

---

## 1. Decisiones Técnicas y Arquitectura

Para el desarrollo actual, **todo el flujo corre 100% en entorno local**. La arquitectura está diseñada para escalar sin fricciones hacia la nube en la fase final:

* **Backend:** ASP.NET Core (.NET 10).
  * **Acceso a datos:** **ADO.NET puro** (`Microsoft.Data.SqlClient`) utilizando el patrón *Repository*, consultas parametrizadas (`SqlParameter`) para prevenir inyección SQL y manejo asíncrono (`async/await`, `await using`). *Decisión: No se utiliza Entity Framework para mantener control explícito sobre las consultas SQL y rendimiento.*
  * **Despliegue futuro:** Azure App Service.
* **Frontend:** React.
  * **Despliegue futuro:** Vercel.
* **Base de Datos:** SQL Server 2022 ejecutándose en contenedor Docker (`sqlserver-findly`).
  * **Control de versiones de BD:** **Flyway** (`flyway-findly`) mediante Docker Compose. *Decisión: Nadie crea ni altera tablas manualmente en DBeaver/SSMS; todo cambio estructural debe ir en un script versionado (`V1__...sql`, `V2__...sql`, etc.) dentro de `database/migrations/`.*
* **Gestión de Secretos y Multi-OS:**
  * Un único archivo `.env` en la **raíz del proyecto** (`01_findly/.env`), ignorado por Git (`.gitignore`).
  * `appsettings.json` mantiene valores de marcador (`CHANGE_ME`) para nunca exponer contraseñas en GitHub.
  * Scripts de arranque dentro de `backend/` (`run-backend-linux.sh` para Linux/macOS y `run-backend.ps1` para Windows) que leen el `.env` de la raíz, expanden variables reutilizadas (`${MSSQL_SA_PASSWORD}`) y ejecutan `dotnet run`.

---

## 2. Configuración del Entorno Local (Paso a Paso)

### 2.1. Configurar el archivo `.env`
Cada integrante debe crear un archivo `.env` en la raíz del proyecto (`01_findly/.env`):

```env
MSSQL_SA_PASSWORD=TuContraseñaSeguraAqui123!
ConnectionStrings__DefaultConnection="Server=localhost,1433;Database=findly_db;User Id=sa;Password=${MSSQL_SA_PASSWORD};TrustServerCertificate=True;"
```

> **Nota técnica:** En ASP.NET Core, el doble guion bajo (`__`) en variables de entorno sobrescribe automáticamente la jerarquía `ConnectionStrings:DefaultConnection` de `appsettings.json`.

### 2.2. Levantar Base de Datos y Migraciones (Docker + Flyway)
Desde la raíz del proyecto (`01_findly/`):

```bash
# 1. Levantar el contenedor de SQL Server
docker compose up -d sqlserver

# 2. Crear la base de datos findly_db (solo la primera vez)
docker exec -it sqlserver-findly /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "TuContraseñaSeguraAqui123!" -d master -C -Q "IF DB_ID('findly_db') IS NULL CREATE DATABASE findly_db;"

# 3. Ejecutar las migraciones de Flyway
docker compose up flyway
```

### 2.3. Levantar el Backend (.NET 10)
Desde la carpeta `backend/`:

* **Linux / macOS:**
  ```bash
  chmod +x run-backend-linux.sh
  ./run-backend-linux.sh
  ```
* **Windows (PowerShell):**
  ```powershell
  .\run-backend.ps1
  ```
  *(Si Windows bloquea la ejecución de scripts por primera vez, ejecutar: `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`)*

---

## 3. Reglas de Negocio y Roles

### 3.1. Roles del Sistema
* **Invitado:** Usuario no autenticado. Solo puede visualizar el catálogo de objetos perdidos.
* **Cliente:** Usuario autenticado con rol `Cliente`. Puede visualizar objetos perdidos y **reservar** objetos disponibles.
* **Admin:** Usuario autenticado con rol `Admin`. Puede registrar objetos perdidos, registrar entregas, visualizar el historial de entregados y realizar borrado lógico.

### 3.2. Ciclo de Vida y Estados del Objeto
Todo objeto pasa por uno de los siguientes 4 estados definidos en `objeto_estado`:
1. **`Perdido`:** Estado inicial al registrarse. Disponible para ser visualizado y reservado.
2. **`Reservado`:** Un `Cliente` reclamó/reservó el objeto.
3. **`Entregado`:** Un `Admin` validó la identidad del dueño y entregó físicamente el objeto.
4. **`Eliminado`:** Borrado lógico ejecutado por un `Admin` (no se elimina el registro físico de SQL Server para conservar auditoría).

### 3.3. Regla Crítica: Expiración de Reserva a las 24 Horas
* Cuando un `Cliente` reserva un objeto en estado `Perdido`, este cambia a `Reservado`, se guarda el ID del usuario que reservó y se registra la marca de tiempo de expiración (`FechaReserva` + **24 horas**).
* Si transcurren las **24 horas** sin que un `Admin` registre la entrega (`Entregado`), **el objeto se desbloquea automáticamente** y vuelve al estado `Perdido` para que otro usuario pueda reservarlo.
* *Implementación técnica:* Se validará la expiración tanto al consultar/intentar reservar un objeto (actualizando su estado si `SYSUTCDATETIME() > FechaExpiracionReserva`) como mediante un servicio en segundo plano (`BackgroundService` en .NET) si se requiere limpieza periódica.

---

## 4. Diseño de la Base de Datos (SQL Server)

Convención de archivos en `database/migrations/`: `V{numero}__{descripcion_en_snake_case}.sql`.

1. **`roles`**: Catálogo de roles (`Id`, `Nombre` -> `'Admin'`, `'Cliente'`).
2. **`usuarios`**: Cuentas de acceso (`Id`, `Correo` UNIQUE, `PasswordHash`, `Activo`, `FechaCreacion`).
3. **`usuario_detalle`**: **Tabla intermedia** (relación N:M entre `usuarios` y `roles`). Contiene `Id`, `UsuarioId` (FK), `RolId` (FK), `FechaAsignacion`, con restricción `UNIQUE(UsuarioId, RolId)`.
4. **`objeto_categoria`**: Catálogo de categorías (`Id`, `Nombre`, `Descripcion`).
5. **`objeto_estado`**: Catálogo de estados (`Id`, `Nombre` -> `'Perdido'`, `'Entregado'`, `'Reservado'`, `'Eliminado'`).
6. **`objeto`**: Entidad central del sistema:
   * Datos descriptivos: `Id`, `Titulo`, `Descripcion`, `LugarHallazgo`, `FechaHallazgo`, `ImagenUrl` (opcional).
   * Relaciones: `CategoriaId` (FK -> `objeto_categoria`), `EstadoId` (FK -> `objeto_estado`), `RegistradoPorUsuarioId` (FK -> `usuarios`).
   * Datos de reserva: `ReservadoPorUsuarioId` (FK nullable -> `usuarios`), `FechaReserva` (DATETIME2 nullable), `FechaExpiracionReserva` (DATETIME2 nullable).
   * Datos de entrega: `EntregadoPorUsuarioId` (FK nullable -> `usuarios`), `NombreReceptor` (NVARCHAR nullable), `DocumentoReceptor` (NVARCHAR nullable), `FechaEntrega` (DATETIME2 nullable).

---

## 5. Backlog y Plan de Trabajo por Integrante (Full-Stack)

El trabajo se divide en **2 etapas**: primero levantamos la **Base Común (Fase 0)** para que todos compartan exactamente las mismas tablas y esqueletos de proyecto, y luego cada integrante desarrolla su **módulo vertical completo** (BD + Backend + Frontend) en su rama personal.

### Etapa 1: Base Común (Prioridad Máxima — Merge a `main` antes de avanzar)

| ID | Capa | Responsable | Rama | Tarea |
| :--- | :--- | :--- | :--- | :--- |
| **CORE-1** | `BD` | **Samuel** | `feature/samuel` | Crear `V1__create_catalogs.sql` (`roles`, `objeto_categoria`, `objeto_estado` con los 4 estados obligatorios y categorías iniciales). |
| **CORE-2** | `BD` | **Samuel** | `feature/samuel` | Crear `V2__create_users_and_roles.sql` (`usuarios` y tabla intermedia `usuario_detalle`). |
| **CORE-3** | `BD` | **Allison** | `feature/allison` | Crear `V3__create_objeto_table.sql` (tabla `objeto` con campos de reserva 24h y entrega). |
| **CORE-4** | `BD` | **Jorge** | `feature/jorge` | Crear `V4__seed_test_data.sql` (usuarios de prueba Admin/Cliente y objetos de ejemplo en local). |
| **CORE-5** | `BE` | **Allison** | `feature/allison` | Configurar estructura base en .NET (`Repositories/`, `Services/`, `DTOs/`, `Controllers/`, políticas CORS para React local y manejo global de errores). |
| **CORE-6** | `FE` | **Jorge** | `feature/jorge` | Configurar estructura base en React (rutas, cliente HTTP Axios/Fetch apuntando a `http://localhost:5212`, layout principal y manejo de estado de sesión/rol). |

---

### Etapa 2: Módulos Verticales por Integrante

#### Allison (`feature/allison`) — Módulo: Autenticación, Usuarios y Roles (`usuario_detalle`)
* **SAM-BE-1:** Implementar `UsuarioRepository` con ADO.NET (consultas con `JOIN` entre `usuarios`, `usuario_detalle` y `roles`).
* **SAM-BE-2:** Implementar endpoints `POST /api/auth/register` (asigna rol `Cliente` en `usuario_detalle`) y `POST /api/auth/login` (generación de JWT con claims de usuario y roles).
* **SAM-BE-3:** Configurar políticas de autorización en .NET (`[Authorize(Roles = "Admin")]`, `[Authorize(Roles = "Cliente")]`).
* **SAM-FE-1:** Diseñar y maquetar vistas de **Login** y **Registro** (diseño UI pendiente).
* **SAM-FE-2:** Implementar contexto de autenticación en React (guardar token/rol, proteger rutas de `Admin` y `Cliente`, permitir navegación libre como `Invitado`).

#### Samuel (`feature/samuel`) — Módulo: Catálogos, Registro y Visualización de Objetos Perdidos
* **ALL-BE-1:** Implementar `CatalogoRepository` y endpoint `GET /api/catalogos` (devuelve lista de `objeto_categoria` y `objeto_estado`).
* **ALL-BE-2:** Implementar `ObjetoRepository` (métodos de inserción y consulta con filtros por categoría, estado y texto).
* **ALL-BE-3:** Implementar `POST /api/objetos` (solo `Admin`): registra un objeto nuevo con estado inicial `Perdido`.
* **ALL-BE-4:** Implementar `GET /api/objetos` (público: `Admin`, `Cliente`, `Invitado`): lista objetos perdidos disponibles (excluyendo `Eliminado` y `Entregado` en la vista pública).
* **ALL-FE-1:** Diseñar y maquetar la vista principal de **Catálogo de Objetos Perdidos** con barra de búsqueda y filtro por categorías (vista compartida para `Invitado`, `Cliente` y `Admin`).
* **ALL-FE-2:** Diseñar y maquetar el formulario/modal de **Registrar Objeto Perdido** (exclusivo para `Admin`).

#### Jorge (`feature/jorge`) — Módulo: Reservas (Regla 24h), Entregas e Historial
* **JOR-BE-1:** Implementar lógica de **desbloqueo de 24 horas** en `ObjetoRepository` / `ObjetoService` (libera a `Perdido` cualquier objeto `Reservado` cuya `FechaExpiracionReserva` haya vencido).
* **JOR-BE-2:** Implementar `POST /api/objetos/{id}/reservar` (solo `Cliente`): valida disponibilidad, cambia estado a `Reservado`, guarda `ReservadoPorUsuarioId` y fija expiración a +24 horas.
* **JOR-BE-3:** Implementar `POST /api/objetos/{id}/entregar` (solo `Admin`): cambia estado a `Entregado` y registra datos del receptor y fecha.
* **JOR-BE-4:** Implementar `GET /api/objetos/entregados` (solo `Admin`): lista historial completo de objetos entregados.
* **JOR-BE-5:** Implementar `DELETE /api/objetos/{id}` (solo `Admin`): borrado lógico cambiando estado a `Eliminado`.
* **JOR-FE-1:** Diseñar y maquetar flujo de **Reservar Objeto** para `Cliente` (botón de reserva, confirmación y visualización de tiempo restante de las 24h).
* **JOR-FE-2:** Diseñar y maquetar modal de **Registrar Entrega** y vista de **Historial de Objetos Entregados** para `Admin`.
* **JOR-FE-3:** Implementar acción de **Eliminar objeto** (borrado lógico) en el panel de `Admin` y pulido general de diseños pendientes.

---

## 6. Protocolo de Trabajo en GitHub

1. **Ramas personales:** Cada integrante trabaja exclusivamente en su rama asignada:
   * `feature/samuel`
   * `feature/allison`
   * `feature/jorge`
2. **Sincronización de Fase 0:** Al terminar sus tareas `CORE-*`, cada uno hace Pull Request hacia `main`. Una vez mergeadas las 6 tareas base, todos hacen `git pull origin main` sobre su rama personal antes de arrancar la Etapa 2.
3. **Checklist antes de hacer Pull Request (PR):**
   * `docker compose up flyway` aplica todas las migraciones sin errores.
   * El backend compila y levanta con `./run-backend-linux.sh` o `.\run-backend.ps1`.
   * El frontend en React compila y corre sin errores en consola.
4. **Seguridad:** Prohibido subir `.env` o contraseñas reales en `appsettings.json`.