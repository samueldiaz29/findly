using System.Data;
using backend.Data;
using backend.DTOs.request;
using backend.Models;
using Microsoft.Data.SqlClient;

namespace backend.Repositories.impl;

public class ObjetoRepositoryImpl : IObjetoRepository
{
    private readonly ConexionBD _conexionBD;

    public ObjetoRepositoryImpl(ConexionBD conexionBD) => _conexionBD = conexionBD;

    private const string HoraUtc = "DECLARE @ahora DATETIME2 = SYSUTCDATETIME();\n";

    private const string LiberarVencidas = """
        UPDATE o SET EstadoId = perdido.Id, ReservadoPorUsuarioId = NULL,
                     FechaReserva = NULL, FechaExpiracionReserva = NULL
        FROM dbo.objeto o
        JOIN dbo.objeto_estado actual ON actual.Id = o.EstadoId AND actual.Nombre = N'Reservado'
        CROSS JOIN dbo.objeto_estado perdido
        WHERE perdido.Nombre = N'Perdido' AND o.FechaExpiracionReserva <= @ahora;
        """;

    private const string Consulta = """
        SELECT o.Id, o.Titulo, o.Descripcion, o.LugarHallazgo, o.FechaHallazgo, o.ImagenUrl,
               c.Nombre, e.Nombre, o.FechaExpiracionReserva, o.NombreReceptor, o.FechaEntrega,
               admin.NombreCompleto, o.CategoriaId, o.EstadoId, o.RegistradoPorUsuarioId,
               o.FechaRegistro, reservador.NombreCompleto
        FROM dbo.objeto o
        JOIN dbo.objeto_categoria c ON c.Id = o.CategoriaId
        JOIN dbo.objeto_estado e ON e.Id = o.EstadoId
        LEFT JOIN dbo.usuarios admin ON admin.Id = o.EntregadoPorUsuarioId
        LEFT JOIN dbo.usuarios reservador ON reservador.Id = o.ReservadoPorUsuarioId AND e.Nombre = N'Reservado'
        """;

    public async Task<List<Objeto>> Listar(string? estado, int? reservadoPor, CancellationToken ct)
    {
        const string filtro = """
            WHERE (e.Nombre = @estado OR (@estado IS NULL AND e.Nombre IN (N'Perdido', N'Reservado')))
              AND (@usuario IS NULL OR o.ReservadoPorUsuarioId = @usuario)
            ORDER BY CASE WHEN e.Nombre = N'Entregado' THEN o.FechaEntrega ELSE o.FechaHallazgo END DESC, o.Id DESC;
            """;
        var sql = HoraUtc + LiberarVencidas + "\n" + Consulta + "\n" + filtro;
        var objetos = new List<Objeto>();
        await using var cn = _conexionBD.ObtenerConexion();
        await cn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, cn);
        cmd.Parameters.Add("@estado", SqlDbType.NVarChar, 50).Value = (object?)estado ?? DBNull.Value;
        cmd.Parameters.Add("@usuario", SqlDbType.Int).Value = (object?)reservadoPor ?? DBNull.Value;
        await using var lector = await cmd.ExecuteReaderAsync(ct);
        while (await lector.ReadAsync(ct))
            objetos.Add(Leer(lector));
        return objetos;
    }

    public async Task<Objeto?> ObtenerDetalleAsync(int id, int? usuarioId, bool esAdmin, CancellationToken ct)
    {
        const string filtro = """
            WHERE o.Id = @id AND (
                e.Nombre = N'Perdido'
                OR (@esAdmin = 1 AND e.Nombre IN (N'Reservado', N'Entregado'))
                OR (e.Nombre = N'Reservado' AND o.ReservadoPorUsuarioId = @usuario)
            );
            """;
        var sql = HoraUtc + LiberarVencidas + "\n" + Consulta + "\n" + filtro;
        await using var cn = _conexionBD.ObtenerConexion();
        await cn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, cn);
        cmd.Parameters.Add("@id", SqlDbType.Int).Value = id;
        cmd.Parameters.Add("@usuario", SqlDbType.Int).Value = (object?)usuarioId ?? DBNull.Value;
        cmd.Parameters.Add("@esAdmin", SqlDbType.Bit).Value = esAdmin;
        await using var lector = await cmd.ExecuteReaderAsync(ct);
        return await lector.ReadAsync(ct) ? Leer(lector) : null;
    }

    public async Task<Objeto?> Reservar(int id, int usuarioId, CancellationToken ct)
    {
        const string actualizar = """
            DECLARE @ahora DATETIME2 = SYSUTCDATETIME();
            UPDATE o SET EstadoId = reservado.Id, ReservadoPorUsuarioId = @usuario,
                         FechaReserva = @ahora, FechaExpiracionReserva = DATEADD(hour, 24, @ahora)
            FROM dbo.objeto o
            JOIN dbo.objeto_estado e ON e.Id = o.EstadoId
            CROSS JOIN dbo.objeto_estado reservado
            WHERE o.Id = @id AND reservado.Nombre = N'Reservado'
              AND (e.Nombre = N'Perdido'
                   OR (e.Nombre = N'Reservado' AND o.FechaExpiracionReserva <= @ahora));
            IF @@ROWCOUNT = 1
            """;
        await using var cn = _conexionBD.ObtenerConexion();
        await cn.OpenAsync(ct);
        await using var tx = (SqlTransaction)await cn.BeginTransactionAsync(ct);
        await using var cmd = new SqlCommand(actualizar + "\n" + Consulta + "\nWHERE o.Id = @id;", cn, tx);
        cmd.Parameters.Add("@id", SqlDbType.Int).Value = id;
        cmd.Parameters.Add("@usuario", SqlDbType.Int).Value = usuarioId;

        Objeto? resultado;
        await using (var lector = await cmd.ExecuteReaderAsync(ct))
            resultado = await lector.ReadAsync(ct) ? Leer(lector) : null;
        await tx.CommitAsync(ct);
        return resultado;
    }

    public async Task<int> Entregar(int id, int usuarioId, EntregaRq entrega, CancellationToken ct)
    {
        const string sql = """
            DECLARE @ahora DATETIME2 = SYSUTCDATETIME();
            UPDATE o SET EstadoId = entregado.Id, EntregadoPorUsuarioId = @usuario,
                         NombreReceptor = @receptor, DocumentoReceptor = @documento, FechaEntrega = @ahora,
                         ReservadoPorUsuarioId = CASE WHEN vencida.Si = 1 THEN NULL ELSE o.ReservadoPorUsuarioId END,
                         FechaReserva = CASE WHEN vencida.Si = 1 THEN NULL ELSE o.FechaReserva END,
                         FechaExpiracionReserva = CASE WHEN vencida.Si = 1 THEN NULL ELSE o.FechaExpiracionReserva END
            FROM dbo.objeto o
            JOIN dbo.objeto_estado e ON e.Id = o.EstadoId
            CROSS JOIN dbo.objeto_estado entregado
            CROSS APPLY (VALUES (CASE WHEN o.FechaExpiracionReserva <= @ahora THEN 1 ELSE 0 END)) vencida(Si)
            WHERE o.Id = @id AND entregado.Nombre = N'Entregado'
              AND e.Nombre IN (N'Perdido', N'Reservado');
            """;
        await using var cn = _conexionBD.ObtenerConexion();
        await cn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, cn);
        cmd.Parameters.Add("@id", SqlDbType.Int).Value = id;
        cmd.Parameters.Add("@usuario", SqlDbType.Int).Value = usuarioId;
        cmd.Parameters.Add("@receptor", SqlDbType.NVarChar, 150).Value = entrega.NombreReceptor.Trim();
        cmd.Parameters.Add("@documento", SqlDbType.NVarChar, 50).Value = entrega.DocumentoReceptor.Trim();
        return await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task<int> Eliminar(int id, CancellationToken ct)
    {
        const string sql = """
            UPDATE o SET EstadoId = eliminado.Id
            FROM dbo.objeto o
            CROSS JOIN dbo.objeto_estado eliminado
            WHERE o.Id = @id AND eliminado.Nombre = N'Eliminado' AND o.EstadoId <> eliminado.Id;
            """;
        await using var cn = _conexionBD.ObtenerConexion();
        await cn.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, cn);
        cmd.Parameters.Add("@id", SqlDbType.Int).Value = id;
        return await cmd.ExecuteNonQueryAsync(ct);
    }

    private static Objeto Leer(SqlDataReader lector) => new()
    {
        Id = lector.GetInt32(0),
        Titulo = lector.GetString(1),
        Descripcion = lector.GetString(2),
        LugarHallazgo = lector.GetString(3),
        FechaHallazgo = Utc(lector.GetDateTime(4)),
        ImagenUrl = lector.IsDBNull(5) ? null : lector.GetString(5),
        CategoriaNombre = lector.GetString(6),
        EstadoNombre = lector.GetString(7),
        FechaExpiracionReserva = lector.IsDBNull(8) ? null : Utc(lector.GetDateTime(8)),
        NombreReceptor = lector.IsDBNull(9) ? null : lector.GetString(9),
        FechaEntrega = lector.IsDBNull(10) ? null : Utc(lector.GetDateTime(10)),
        EntregadoPor = lector.IsDBNull(11) ? null : lector.GetString(11),
        CategoriaId = lector.GetInt32(12),
        EstadoId = lector.GetInt32(13),
        RegistradoPorUsuarioId = lector.GetInt32(14),
        FechaRegistro = Utc(lector.GetDateTime(15)),
        ReservadoPor = lector.IsDBNull(16) ? null : lector.GetString(16)
    };

    private static DateTime Utc(DateTime fecha) => DateTime.SpecifyKind(fecha, DateTimeKind.Utc);

    public async Task<int?> CrearAsync(Objeto objeto)
    {
        const string sql = @"
            INSERT INTO dbo.objeto
                (Titulo, Descripcion, LugarHallazgo, FechaHallazgo, ImagenUrl, CategoriaId, EstadoId, RegistradoPorUsuarioId)
            OUTPUT INSERTED.Id
            SELECT @Titulo, @Descripcion, @LugarHallazgo, @FechaHallazgo, @ImagenUrl,
                   c.Id, e.Id, @RegistradoPorUsuarioId
            FROM dbo.objeto_categoria c
            CROSS JOIN dbo.objeto_estado e
            WHERE c.Id = @CategoriaId AND c.Activo = 1 AND e.Nombre = N'Perdido';";

        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Titulo", SqlDbType.NVarChar, 120).Value = objeto.Titulo.Trim();
        command.Parameters.Add("@Descripcion", SqlDbType.NVarChar, 600).Value = objeto.Descripcion.Trim();
        command.Parameters.Add("@LugarHallazgo", SqlDbType.NVarChar, 150).Value = objeto.LugarHallazgo.Trim();
        command.Parameters.Add("@FechaHallazgo", SqlDbType.DateTime2).Value = objeto.FechaHallazgo;
        command.Parameters.Add("@ImagenUrl", SqlDbType.NVarChar, 500).Value = (object?)objeto.ImagenUrl?.Trim() ?? DBNull.Value;
        command.Parameters.Add("@CategoriaId", SqlDbType.Int).Value = objeto.CategoriaId;
        command.Parameters.Add("@RegistradoPorUsuarioId", SqlDbType.Int).Value = objeto.RegistradoPorUsuarioId;

        var result = await command.ExecuteScalarAsync();
        return result is null || result is DBNull ? null : Convert.ToInt32(result);
    }

    public async Task<bool> CategoriaExisteActivaAsync(int categoriaId)
    {
        const string sql = "SELECT COUNT(1) FROM dbo.objeto_categoria WHERE Id = @Id AND Activo = 1;";
        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = categoriaId;
        return Convert.ToInt32(await command.ExecuteScalarAsync()) > 0;
    }

    public async Task<int?> ObtenerEstadoIdAsync(string nombre)
    {
        const string sql = "SELECT Id FROM dbo.objeto_estado WHERE Nombre = @Nombre;";
        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Nombre", SqlDbType.NVarChar, 50).Value = nombre;
        var result = await command.ExecuteScalarAsync();
        return result is null || result is DBNull ? null : Convert.ToInt32(result);
    }

    public async Task<List<Objeto>> BuscarAsync(int? categoriaId, int? estadoId, string? texto)
    {
        const string consulta = @"
            SELECT o.Id, o.Titulo, o.Descripcion, o.LugarHallazgo, o.FechaHallazgo, o.ImagenUrl,
                   o.CategoriaId, c.Nombre AS CategoriaNombre, o.EstadoId, e.Nombre AS EstadoNombre,
                   o.RegistradoPorUsuarioId, o.FechaRegistro
            FROM dbo.objeto o
            INNER JOIN dbo.objeto_categoria c ON c.Id = o.CategoriaId
            INNER JOIN dbo.objeto_estado e ON e.Id = o.EstadoId
            WHERE (@CategoriaId IS NULL OR o.CategoriaId = @CategoriaId)
              AND (@EstadoId IS NULL OR o.EstadoId = @EstadoId)
              AND (@Texto IS NULL OR o.Titulo LIKE @Texto OR o.Descripcion LIKE @Texto OR o.LugarHallazgo LIKE @Texto)
            ORDER BY o.FechaRegistro DESC, o.Id DESC;";

        var objetos = new List<Objeto>();
        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();
        var sql = HoraUtc + LiberarVencidas + "\n" + consulta;
        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@CategoriaId", SqlDbType.Int).Value = (object?)categoriaId ?? DBNull.Value;
        command.Parameters.Add("@EstadoId", SqlDbType.Int).Value = (object?)estadoId ?? DBNull.Value;
        var textoParameter = command.Parameters.Add("@Texto", SqlDbType.NVarChar, 612);
        textoParameter.Value = string.IsNullOrWhiteSpace(texto) ? DBNull.Value : $"%{texto.Trim()}%";

        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            objetos.Add(new Objeto
            {
                Id = reader.GetInt32(reader.GetOrdinal("Id")),
                Titulo = reader.GetString(reader.GetOrdinal("Titulo")),
                Descripcion = reader.GetString(reader.GetOrdinal("Descripcion")),
                LugarHallazgo = reader.GetString(reader.GetOrdinal("LugarHallazgo")),
                FechaHallazgo = reader.GetDateTime(reader.GetOrdinal("FechaHallazgo")),
                ImagenUrl = reader.IsDBNull(reader.GetOrdinal("ImagenUrl")) ? null : reader.GetString(reader.GetOrdinal("ImagenUrl")),
                CategoriaId = reader.GetInt32(reader.GetOrdinal("CategoriaId")),
                CategoriaNombre = reader.GetString(reader.GetOrdinal("CategoriaNombre")),
                EstadoId = reader.GetInt32(reader.GetOrdinal("EstadoId")),
                EstadoNombre = reader.GetString(reader.GetOrdinal("EstadoNombre")),
                RegistradoPorUsuarioId = reader.GetInt32(reader.GetOrdinal("RegistradoPorUsuarioId")),
                FechaRegistro = reader.GetDateTime(reader.GetOrdinal("FechaRegistro"))
            });
        }

        return objetos;
    }
}
