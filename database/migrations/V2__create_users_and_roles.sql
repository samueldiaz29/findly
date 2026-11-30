IF OBJECT_ID(N'dbo.usuarios', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.usuarios (
        Id INT IDENTITY(1,1) NOT NULL,
        NombreCompleto NVARCHAR(150) NOT NULL,
        Correo NVARCHAR(180) NOT NULL,
        PasswordHash NVARCHAR(255) NOT NULL,
        Activo BIT NOT NULL CONSTRAINT DF_usuarios_Activo DEFAULT (1),
        FechaCreacion DATETIME2(0) NOT NULL CONSTRAINT DF_usuarios_FechaCreacion DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_usuarios PRIMARY KEY CLUSTERED (Id),
        CONSTRAINT UQ_usuarios_Correo UNIQUE (Correo)
    );
END;
GO

IF OBJECT_ID(N'dbo.usuario_detalle', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.usuario_detalle (
        Id INT IDENTITY(1,1) NOT NULL,
        UsuarioId INT NOT NULL,
        RolId INT NOT NULL,
        FechaAsignacion DATETIME2(0) NOT NULL CONSTRAINT DF_usuario_detalle_FechaAsignacion DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_usuario_detalle PRIMARY KEY CLUSTERED (Id),
        CONSTRAINT FK_usuario_detalle_usuario FOREIGN KEY (UsuarioId)
            REFERENCES dbo.usuarios (Id),
        CONSTRAINT FK_usuario_detalle_rol FOREIGN KEY (RolId)
            REFERENCES dbo.roles (Id),
        CONSTRAINT UQ_usuario_detalle_Usuario_Rol UNIQUE (UsuarioId, RolId)
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_usuario_detalle_RolId' AND object_id = OBJECT_ID(N'dbo.usuario_detalle'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_usuario_detalle_RolId
        ON dbo.usuario_detalle (RolId)
        INCLUDE (UsuarioId);
END;
GO