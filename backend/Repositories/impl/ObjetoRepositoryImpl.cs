using System.Data;
using backend.Data;
using backend.Models;
using Microsoft.Data.SqlClient;

namespace backend.Repositories.impl;

public class ObjetoRepositoryImpl : IObjetoRepository
{
    private readonly ConexionBD _conexionBD;

    public ObjetoRepositoryImpl(ConexionBD conexionBD) => _conexionBD = conexionBD;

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
        const string sql = @"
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
