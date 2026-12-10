IF OBJECT_ID(N'dbo.objeto', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.objeto (
        Id INT IDENTITY(1,1) NOT NULL,
        Titulo NVARCHAR(120) NOT NULL,
        Descripcion NVARCHAR(600) NOT NULL,
        LugarHallazgo NVARCHAR(150) NOT NULL,
        FechaHallazgo DATETIME2(0) NOT NULL,
        ImagenUrl NVARCHAR(500) NULL,
        CategoriaId INT NOT NULL,
        EstadoId INT NOT NULL,
        RegistradoPorUsuarioId INT NOT NULL,
        FechaRegistro DATETIME2(0) NOT NULL CONSTRAINT DF_objeto_FechaRegistro DEFAULT (SYSUTCDATETIME()),
        ReservadoPorUsuarioId INT NULL,
        FechaReserva DATETIME2(0) NULL,
        FechaExpiracionReserva DATETIME2(0) NULL,
        EntregadoPorUsuarioId INT NULL,
        NombreReceptor NVARCHAR(150) NULL,
        DocumentoReceptor NVARCHAR(50) NULL,
        FechaEntrega DATETIME2(0) NULL,
        CONSTRAINT PK_objeto PRIMARY KEY CLUSTERED (Id),
        CONSTRAINT FK_objeto_categoria FOREIGN KEY (CategoriaId)
            REFERENCES dbo.objeto_categoria (Id),
        CONSTRAINT FK_objeto_estado FOREIGN KEY (EstadoId)
            REFERENCES dbo.objeto_estado (Id),
        CONSTRAINT FK_objeto_registrado_usuario FOREIGN KEY (RegistradoPorUsuarioId)
            REFERENCES dbo.usuarios (Id),
        CONSTRAINT FK_objeto_reservado_usuario FOREIGN KEY (ReservadoPorUsuarioId)
            REFERENCES dbo.usuarios (Id),
        CONSTRAINT FK_objeto_entregado_usuario FOREIGN KEY (EntregadoPorUsuarioId)
            REFERENCES dbo.usuarios (Id),
        CONSTRAINT CK_objeto_reserva_coherencia CHECK (
            (ReservadoPorUsuarioId IS NULL AND FechaReserva IS NULL AND FechaExpiracionReserva IS NULL)
            OR
            (ReservadoPorUsuarioId IS NOT NULL AND FechaReserva IS NOT NULL AND FechaExpiracionReserva IS NOT NULL AND FechaExpiracionReserva > FechaReserva)
        ),
        CONSTRAINT CK_objeto_entrega_coherencia CHECK (
            (EntregadoPorUsuarioId IS NULL AND NombreReceptor IS NULL AND DocumentoReceptor IS NULL AND FechaEntrega IS NULL)
            OR
            (EntregadoPorUsuarioId IS NOT NULL AND NombreReceptor IS NOT NULL AND DocumentoReceptor IS NOT NULL AND FechaEntrega IS NOT NULL)
        )
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_objeto_EstadoId' AND object_id = OBJECT_ID(N'dbo.objeto'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_objeto_EstadoId
        ON dbo.objeto (EstadoId);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_objeto_CategoriaId' AND object_id = OBJECT_ID(N'dbo.objeto'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_objeto_CategoriaId
        ON dbo.objeto (CategoriaId);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_objeto_FechaExpiracionReserva' AND object_id = OBJECT_ID(N'dbo.objeto'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_objeto_FechaExpiracionReserva
        ON dbo.objeto (EstadoId, FechaExpiracionReserva);
END;
GO
