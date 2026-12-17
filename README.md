# Findly

Findly es una aplicación web para publicar y consultar objetos encontrados, con el objetivo de facilitar que vuelvan a sus dueños. La interfaz permite explorar el catálogo, revisar la información de cada objeto y, para usuarios administradores, registrar nuevos hallazgos y gestionar catálogos.

## ¿Qué permite hacer la web?

- **Iniciar sesión y crear una cuenta:** el formulario permite registrarse como cliente e iniciar sesión. La API autentica las cuentas y entrega un token; el rol asociado determina las opciones disponibles.
- **Consultar el catálogo:** buscar objetos por nombre y filtrarlos por categoría. Cada tarjeta muestra nombre, estado, ubicación, fecha y, si existe, una fotografía.
- **Ver la ficha de un objeto:** consultar su descripción, fotografía, ubicación y fecha del hallazgo, además de su estado actual.
- **Registrar objetos (Admin):** añadir nombre, descripción, lugar y fecha del hallazgo, categoría y una fotografía opcional. La imagen admite JPG, PNG, WEBP o GIF y un máximo de 5 MB. Al publicarlo, el objeto aparece inicialmente como `Perdido`.
- **Gestionar catálogos (Admin):** acceder al área de gestión de categorías y estados de objetos.

Los estados que maneja el proyecto son `Perdido`, `Reservado`, `Entregado` y `Eliminado`. El diseño contempla reservas por 24 horas y la gestión de entregas. En la versión actual, los botones para reservar y registrar una entrega informan que esas acciones aún no están disponibles en el backend.

## Roles y acceso

- **Cliente:** puede iniciar sesión y consultar el catálogo.
- **Admin:** además de consultar, puede registrar objetos y acceder a la gestión.
- **Invitado:** el backend permite consultar objetos sin autenticación; actualmente la aplicación web muestra la pantalla de inicio de sesión antes de entrar a sus rutas.

## Tecnologías

- **Frontend:** React, React Router y Vite.
- **Backend:** ASP.NET Core sobre .NET 10, con API REST, autenticación JWT y acceso a SQL Server mediante ADO.NET.
- **Base de datos:** SQL Server; las migraciones de esquema se encuentran en `database/migrations/` y se ejecutan con Flyway.

## Estructura del proyecto

```text
backend/       API, autenticación y acceso a datos
database/      Migraciones SQL de Flyway
frontend/      Aplicación web React
design/        Material de diseño del proyecto
compose.yaml   Configuración del servicio Flyway
```

## Ejecución local

Se requiere Node.js con npm, .NET 10 y una instancia de SQL Server accesible. Configura las credenciales y cadenas de conexión localmente; no publiques secretos en el repositorio. La API necesita una clave JWT (`Jwt:Key` o `JWT_SECRET_KEY`) y la configuración de SQL Server que consume `ConexionBD`.

1. Configura las variables que requiere `compose.yaml` para conectarse a tu instancia SQL Server y ejecuta las migraciones desde la raíz:

   ```bash
   docker compose run --rm flyway
   ```

2. Inicia el backend:

   ```bash
   cd backend
   dotnet restore
   dotnet run
   ```

   El proxy de desarrollo del frontend espera la API en `http://localhost:5212`.

3. En otra terminal, inicia el frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Abre la dirección local que indique Vite, normalmente `http://localhost:5173`.

La API publica comprobaciones de estado en `/health/live` y `/health/ready`. En entorno de desarrollo también expone el documento OpenAPI en `/openapi/v1.json`.

## Rutas principales de la web

- `/` y `/objetos`: catálogo.
- `/objetos/:id`: detalle de un objeto.
- `/objetos/nuevo`: formulario de registro, restringido a Admin.
- `/gestion`: gestión de catálogos, restringida a Admin.

## Documentación adicional

- [Guía de ejecución local](backend/docs/execution.md)
- [Reglas de negocio](backend/docs/bussines_rules.md)
- [Estructura de la base de datos](backend/docs/bd_structure.md)
