IF OBJECT_ID(N'dbo.objeto', N'U') IS NULL
    THROW 51004, N'Aplica V3__create_objeto_table.sql antes de ejecutar V4.', 1;
GO

DECLARE @adminHash NVARCHAR(255) = N'${findlyAdminHash}';
DECLARE @clienteHash NVARCHAR(255) = N'${findlyClienteHash}';

IF LEN(@adminHash) <> 84 OR LEN(@clienteHash) <> 84
   OR @adminHash LIKE N'%[^A-Za-z0-9+/=]%'
   OR @clienteHash LIKE N'%[^A-Za-z0-9+/=]%'
    THROW 51005, N'Configura los hashes de prueba antes de ejecutar V4.', 1;

DECLARE @usuariosPrueba TABLE (
    Correo NVARCHAR(180) NOT NULL PRIMARY KEY,
    Nombre NVARCHAR(150) NOT NULL,
    Rol NVARCHAR(50) NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL
);

INSERT @usuariosPrueba (Correo, Nombre, Rol, PasswordHash) VALUES
    (N'admin@findly.test', N'Admin de prueba', N'Admin', @adminHash),
    (N'cliente@findly.test', N'Cliente de prueba', N'Cliente', @clienteHash);

INSERT dbo.usuarios (Correo, NombreCompleto, PasswordHash)
SELECT p.Correo, p.Nombre, p.PasswordHash
FROM @usuariosPrueba p
WHERE NOT EXISTS (SELECT 1 FROM dbo.usuarios u WHERE u.Correo = p.Correo);

INSERT dbo.usuario_detalle (UsuarioId, RolId)
SELECT u.Id, r.Id
FROM @usuariosPrueba p
JOIN dbo.usuarios u ON u.Correo = p.Correo
    AND u.PasswordHash COLLATE Latin1_General_100_BIN2 = p.PasswordHash COLLATE Latin1_General_100_BIN2
JOIN dbo.roles r ON r.Nombre = p.Rol
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.usuario_detalle d WHERE d.UsuarioId = u.Id AND d.RolId = r.Id
);

DECLARE @admin INT = (
    SELECT Id FROM dbo.usuarios WHERE Correo = N'admin@findly.test'
        AND PasswordHash COLLATE Latin1_General_100_BIN2 = @adminHash COLLATE Latin1_General_100_BIN2
);
DECLARE @perdido INT = (SELECT Id FROM dbo.objeto_estado WHERE Nombre = N'Perdido');

INSERT dbo.objeto (Titulo, Descripcion, LugarHallazgo, FechaHallazgo, CategoriaId, EstadoId, RegistradoPorUsuarioId)
SELECT p.Titulo, p.Descripcion, p.Lugar, SYSUTCDATETIME(), c.Id, @perdido, @admin
FROM (VALUES
    (N'Mochila negra', N'Mochila con cierre delantero.', N'Biblioteca central', N'Ropa y Accesorios'),
    (N'Audífonos inalámbricos', N'Audífonos negros con estuche.', N'Sala de estudio B', N'Electrónica'),
    (N'Paraguas plegable', N'Paraguas azul con funda.', N'Entrada del edificio A', N'Otros')
) p (Titulo, Descripcion, Lugar, Categoria)
JOIN dbo.objeto_categoria c ON c.Nombre = p.Categoria
WHERE @admin IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.objeto o WHERE o.RegistradoPorUsuarioId = @admin AND o.Titulo = p.Titulo);
