IF OBJECT_ID(N'dbo.roles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.roles (
        Id INT IDENTITY(1,1) NOT NULL,
        Nombre NVARCHAR(50) NOT NULL,
        Descripcion NVARCHAR(200) NULL,
        Activo BIT NOT NULL CONSTRAINT DF_roles_Activo DEFAULT (1),
        CONSTRAINT PK_roles PRIMARY KEY CLUSTERED (Id),
        CONSTRAINT UQ_roles_Nombre UNIQUE (Nombre)
    );
END;
GO

IF OBJECT_ID(N'dbo.objeto_categoria', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.objeto_categoria (
        Id INT IDENTITY(1,1) NOT NULL,
        Nombre NVARCHAR(100) NOT NULL,
        Descripcion NVARCHAR(250) NULL,
        Activo BIT NOT NULL CONSTRAINT DF_objeto_categoria_Activo DEFAULT (1),
        CONSTRAINT PK_objeto_categoria PRIMARY KEY CLUSTERED (Id),
        CONSTRAINT UQ_objeto_categoria_Nombre UNIQUE (Nombre)
    );
END;
GO

IF OBJECT_ID(N'dbo.objeto_estado', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.objeto_estado (
        Id INT IDENTITY(1,1) NOT NULL,
        Nombre NVARCHAR(50) NOT NULL,
        Descripcion NVARCHAR(200) NULL,
        CONSTRAINT PK_objeto_estado PRIMARY KEY CLUSTERED (Id),
        CONSTRAINT UQ_objeto_estado_Nombre UNIQUE (Nombre)
    );
END;
GO

-- Roles base
IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE Nombre = N'Admin')
    INSERT INTO dbo.roles (Nombre, Descripcion) VALUES (N'Admin', N'Administrador del sistema');

IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE Nombre = N'Cliente')
    INSERT INTO dbo.roles (Nombre, Descripcion) VALUES (N'Cliente', N'Usuario registrado que puede reservar objetos');
GO

-- 4 estados obligatorios del ciclo de vida del objeto
IF NOT EXISTS (SELECT 1 FROM dbo.objeto_estado WHERE Nombre = N'Perdido')
    INSERT INTO dbo.objeto_estado (Nombre, Descripcion) VALUES (N'Perdido', N'Objeto registrado y disponible');

IF NOT EXISTS (SELECT 1 FROM dbo.objeto_estado WHERE Nombre = N'Reservado')
    INSERT INTO dbo.objeto_estado (Nombre, Descripcion) VALUES (N'Reservado', N'Objeto reservado temporalmente por 24 horas');

IF NOT EXISTS (SELECT 1 FROM dbo.objeto_estado WHERE Nombre = N'Entregado')
    INSERT INTO dbo.objeto_estado (Nombre, Descripcion) VALUES (N'Entregado', N'Objeto entregado a su dueño o receptor');

IF NOT EXISTS (SELECT 1 FROM dbo.objeto_estado WHERE Nombre = N'Eliminado')
    INSERT INTO dbo.objeto_estado (Nombre, Descripcion) VALUES (N'Eliminado', N'Eliminación lógica para auditoría');
GO

-- Categorías iniciales de objetos
IF NOT EXISTS (SELECT 1 FROM dbo.objeto_categoria WHERE Nombre = N'Electrónica')
    INSERT INTO dbo.objeto_categoria (Nombre, Descripcion) VALUES (N'Electrónica', N'Celulares, cargadores, audífonos, laptops');

IF NOT EXISTS (SELECT 1 FROM dbo.objeto_categoria WHERE Nombre = N'Documentos')
    INSERT INTO dbo.objeto_categoria (Nombre, Descripcion) VALUES (N'Documentos', N'DNI, carnets, tarjetas, llaves con llavero');

IF NOT EXISTS (SELECT 1 FROM dbo.objeto_categoria WHERE Nombre = N'Ropa y Accesorios')
    INSERT INTO dbo.objeto_categoria (Nombre, Descripcion) VALUES (N'Ropa y Accesorios', N'Mochilas, gorras, casacas, lentes, relojes');

IF NOT EXISTS (SELECT 1 FROM dbo.objeto_categoria WHERE Nombre = N'Otros')
    INSERT INTO dbo.objeto_categoria (Nombre, Descripcion) VALUES (N'Otros', N'Objetos que no encajan en categorías anteriores');
GO