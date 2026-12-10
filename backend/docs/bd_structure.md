# Diccionario de Datos y Estructura de Base de Datos — Findly

* **Motor:** SQL Server 2022 (`findly_db`)
* **Gestor de Migraciones:** Flyway (`database/migrations/`)
* **Convención:** Nombres de tablas en `snake_case` y columnas en `PascalCase` (o consistente en todo el proyecto) con tipos estándar de SQL Server (`INT`, `NVARCHAR`, `DATETIME2`, `BIT`).

---

## 1. Diagrama Relacional (Resumen)

```text
[usuarios] 1 ──── * [usuario_detalle] * ──── 1 [roles]
    │
    ├── 1 (RegistradoPorUsuarioId) ──── * [objeto]
    ├── 1 (ReservadoPorUsuarioId)  ──── * [objeto]
    └── 1 (EntregadoPorUsuarioId)  ──── * [objeto]

[objeto_categoria] 1 ──── * [objeto]
[objeto_estado]    1 ──── * [objeto]
```

---

## 2. Detalle de Tablas (Diccionario de Datos)

### 2.1. `roles`
Catálogo maestro de perfiles/roles del sistema.

| Campo | Tipo SQL Server | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `INT` | NO | `PRIMARY KEY IDENTITY(1,1)` | Identificador único del rol. |
| `Nombre` | `NVARCHAR(50)` | NO | `UNIQUE` | Nombre del rol (`Admin`, `Cliente`). |
| `Descripcion` | `NVARCHAR(200)` | SÍ | `NULL` | Descripción de los permisos del rol. |

**Datos semilla obligatorios (`V1`):**
* `1` -> `Admin`
* `2` -> `Cliente`

---

### 2.2. `usuarios`
Cuentas registradas en la plataforma (administradores y clientes).

| Campo | Tipo SQL Server | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `INT` | NO | `PRIMARY KEY IDENTITY(1,1)` | Identificador único del usuario. |
| `Codigo` | `NVARCHAR(100)` | NO | — | Nombres del usuario. |
| `Nombres` | `NVARCHAR(100)` | NO | — | Nombres del usuario. |
| `Apellidos` | `NVARCHAR(100)` | NO | — | Apellidos del usuario. |
| `Correo` | `NVARCHAR(150)` | NO | `UNIQUE` | Correo electrónico usado para iniciar sesión. |
| `Telefono` | `NVARCHAR(20)` | SÍ | `NULL` | Teléfono de contacto (útil para coordinar entregas). |
| `PasswordHash` | `NVARCHAR(255)` | NO | — | Contraseña encriptada (nunca en texto plano). |
| `Activo` | `BIT` | NO | `DEFAULT 1` | Indica si la cuenta está habilitada (`1`) o deshabilitada (`0`). |
| `FechaCreacion` | `DATETIME2` | NO | `DEFAULT SYSUTCDATETIME()` | Fecha y hora UTC de registro de la cuenta. |
| `Dirección` | `NVARCHAR(255)` | NO | — | Dirección del usuario. |

---

### 2.3. `usuario_detalle`
Tabla intermedia que resuelve la relación muchos a muchos ($N:M$) entre `usuarios` y `roles`.

| Campo | Tipo SQL Server | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `INT` | NO | `PRIMARY KEY IDENTITY(1,1)` | Identificador único de la asignación. |
| `UsuarioId` | `INT` | NO | `FK -> usuarios(Id)` | Referencia al usuario. |
| `RolId` | `INT` | NO | `FK -> roles(Id)` | Referencia al rol asignado. |
| `FechaAsignacion` | `DATETIME2` | NO | `DEFAULT SYSUTCDATETIME()` | Fecha y hora UTC en que se asignó el rol. |

* **Restricción compuesta:** `CONSTRAINT UQ_usuario_detalle_Usuario_Rol UNIQUE (UsuarioId, RolId)` para evitar duplicar el mismo rol a un usuario.

---

### 2.4. `objeto_categoria`
Catálogo para clasificar los objetos perdidos y facilitar filtros de búsqueda.

| Campo | Tipo SQL Server | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `INT` | NO | `PRIMARY KEY IDENTITY(1,1)` | Identificador único de la categoría. |
| `Nombre` | `NVARCHAR(80)` | NO | `UNIQUE` | Nombre de la categoría (ej. *Electrónica*, *Documentos*, *Ropa*, *Llaves*, *Accesorios*, *Otros*). |
| `Descripcion` | `NVARCHAR(250)` | SÍ | `NULL` | Detalle opcional de qué incluye la categoría. |

---

### 2.5. `objeto_estado`
Catálogo del ciclo de vida del objeto dentro del sistema.

| Campo | Tipo SQL Server | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `INT` | NO | `PRIMARY KEY IDENTITY(1,1)` | Identificador único del estado. |
| `Nombre` | `NVARCHAR(50)` | NO | `UNIQUE` | Nombre exacto del estado. |
| `Descripcion` | `NVARCHAR(200)` | SÍ | `NULL` | Explicación del estado. |

**Datos semilla obligatorios (`V1`):**
1. `Perdido` — Objeto registrado y disponible para reclamo/reserva.
2. `Reservado` — Objeto reservado temporalmente por un `Cliente` (máximo 24 horas).
3. `Entregado` — Objeto devuelto físicamente a su propietario por un `Admin`.
4. `Eliminado` — Borrado lógico ejecutado por un `Admin`.

---

### 2.6. `objeto`
Tabla principal que centraliza la información del objeto, su reserva temporal (24h) y su entrega final.

| Campo | Tipo SQL Server | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `Id` | `INT` | NO | `PRIMARY KEY IDENTITY(1,1)` | Identificador único del objeto. |
| `Titulo` | `NVARCHAR(120)` | NO | — | Nombre corto del objeto (ej. *Mochila negra Lenovo*). |
| `Descripcion` | `NVARCHAR(600)` | NO | — | Características detalladas, color, marca o señas particulares. |
| `LugarHallazgo` | `NVARCHAR(150)` | NO | — | Ubicación donde fue encontrado el objeto. |
| `FechaHallazgo` | `DATETIME2` | NO | — | Fecha y hora en que se encontró el objeto. |
| `ImagenUrl` | `NVARCHAR(500)` | SÍ | `NULL` | URL o ruta de la fotografía del objeto. |
| `CategoriaId` | `INT` | NO | `FK -> objeto_categoria(Id)` | Categoría a la que pertenece el objeto. |
| `EstadoId` | `INT` | NO | `FK -> objeto_estado(Id)` | Estado actual (`Perdido`, `Reservado`, `Entregado`, `Eliminado`). |
| `RegistradoPorUsuarioId` | `INT` | NO | `FK -> usuarios(Id)` | `Admin` que registró el objeto en el sistema. |
| `FechaRegistro` | `DATETIME2` | NO | `DEFAULT SYSUTCDATETIME()` | Fecha y hora UTC de creación del registro. |
| `ReservadoPorUsuarioId` | `INT` | SÍ | `FK -> usuarios(Id)` | `Cliente` que tiene reservado el objeto (`NULL` si no está reservado). |
| `FechaReserva` | `DATETIME2` | SÍ | `NULL` | Fecha y hora UTC en que el cliente realizó la reserva. |
| `FechaExpiracionReserva` | `DATETIME2` | SÍ | `NULL` | Fecha límite (`FechaReserva + 24 horas`). Si vence, vuelve a `Perdido`. |
| `EntregadoPorUsuarioId` | `INT` | SÍ | `FK -> usuarios(Id)` | `Admin` que validó y registró la entrega física. |
| `NombreReceptor` | `NVARCHAR(150)` | SÍ | `NULL` | Nombre completo de la persona que retiró el objeto. |
| `DocumentoReceptor` | `NVARCHAR(50)` | SÍ | `NULL` | DNI / identificación de quien retiró el objeto. |
| `FechaEntrega` | `DATETIME2` | SÍ | `NULL` | Fecha y hora UTC en que se concretó la entrega. |

---

## 3. Índices Recomendados para Rendimiento (ADO.NET)

Para optimizar las consultas frecuentes de filtrado, validación de expiración de 24 horas y cruces de sesión:

* `IX_objeto_EstadoId` en `objeto(EstadoId)` — Acelera el listado público de objetos en estado `Perdido` e historial de `Entregado`.
* `IX_objeto_CategoriaId` en `objeto(CategoriaId)` — Acelera el filtrado por categoría en el catálogo.
* `IX_objeto_FechaExpiracionReserva` en `objeto(EstadoId, FechaExpiracionReserva)` — Acelera la detección de reservas vencidas (> 24 horas).
* `IX_usuario_detalle_UsuarioId` en `usuario_detalle(UsuarioId)` — Acelera la carga de roles durante el login.

---

## 4. Orden de Migraciones en Flyway (`database/migrations/`)

1. **`V1__create_catalogs.sql`**: Crea `roles`, `objeto_categoria` y `objeto_estado`, e inserta sus valores iniciales obligatorios.
2. **`V2__create_users_and_roles.sql`**: Crea `usuarios` y `usuario_detalle` con sus llaves foráneas y restricciones únicas.
3. **`V3__create_objeto_table.sql`**: Crea la tabla `objeto` con todas sus llaves foráneas e índices.
4. **`V4__seed_test_data.sql`**: Inserta usuarios de prueba (`Admin` y `Cliente`) y objetos de ejemplo para desarrollo local.