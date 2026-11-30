# Findly — Comandos de Ejecución Local

## 1. Iniciar Docker

Verificar que Docker se encuentre iniciado:

```bash
docker ps
```

Este comando permite visualizar los contenedores que se encuentran ejecutándose. Docker Desktop debe estar activo antes de continuar.

---

## 2. Iniciar SQL Server

Desde la raíz del proyecto, ejecutar:

```bash
docker compose up -d sqlserver
```

Este comando inicia el contenedor de SQL Server en segundo plano. Si el contenedor no existe, Docker Compose lo creará utilizando la configuración definida en `docker-compose.yml`.

---

## 3. Ejecutar las migraciones con Flyway

```bash
docker compose up flyway
```

Este comando ejecuta el servicio Flyway, el cual se conecta a SQL Server y aplica las migraciones pendientes que se encuentran en `database/migrations/`.

Flyway registra las migraciones ejecutadas para evitar aplicar nuevamente los cambios que ya fueron procesados.

---

## 4. Ejecutar el backend

Desde el directorio del backend, ejecutar:

```bash
dotnet restore
```

Este comando descarga las dependencias necesarias para el proyecto.

```bash
dotnet run
```

Este comando compila y ejecuta el backend ASP.NET Core, permitiendo que la API esté disponible para recibir solicitudes.

---

## 5. Ejecutar el frontend

Desde el directorio del frontend, ejecutar:

```bash
npm install
```

Este comando instala las dependencias necesarias para ejecutar el frontend.

```bash
npm run dev
```

Este comando inicia el servidor de desarrollo de React, permitiendo acceder a la interfaz de Findly desde el navegador.

---

## 6. Detener los contenedores

Desde la raíz del proyecto, ejecutar:

```bash
docker compose down
```

Este comando detiene y elimina los contenedores definidos en Docker Compose. Los datos de SQL Server se mantienen almacenados en el volumen persistente.

---

## 7. Eliminar los contenedores y los datos

```bash
docker compose down -v
```

Este comando detiene y elimina los contenedores, además de eliminar los volúmenes asociados al proyecto.

<text color="warning" weight="medium">Este comando elimina la persistencia de SQL Server, por lo que se perderán los datos almacenados en el volumen.</text>

---

## 8. Flujo habitual de ejecución

Una vez configurado el entorno local, el orden de ejecución será:

1. Iniciar Docker Desktop.
2. Iniciar SQL Server:

   ```bash
   docker compose up -d sqlserver
   ```

3. Ejecutar Flyway:

   ```bash
   docker compose up flyway
   ```

4. Ejecutar el backend:

   ```bash
   dotnet run
   ```

5. Ejecutar el frontend:

   ```bash
   npm run dev
   ```
