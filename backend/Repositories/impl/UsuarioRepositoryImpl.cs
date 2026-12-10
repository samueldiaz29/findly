using System.Data;
using backend.Data;
using backend.Models;
using Microsoft.Data.SqlClient;

namespace backend.Repositories.impl;

public class UsuarioRepositoryImpl : IUsuarioRepository
{
    private readonly ConexionBD _conexionBD;

    public UsuarioRepositoryImpl(ConexionBD conexionBD)
    {
        _conexionBD = conexionBD;
    }

    public async Task<Usuario?> ObtenerPorCorreoConRolesAsync(string correo)
    {
        const string sql = @"
            SELECT
                u.Id,
                u.NombreCompleto,
                u.Correo,
                u.PasswordHash,
                u.Activo,
                u.FechaCreacion,
                r.Nombre AS RolNombre
            FROM dbo.usuarios u
            LEFT JOIN dbo.usuario_detalle ud ON ud.UsuarioId = u.Id
            LEFT JOIN dbo.roles r ON r.Id = ud.RolId AND r.Activo = 1
            WHERE u.Correo = @Correo;";

        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Correo", SqlDbType.NVarChar, 180).Value = correo.Trim();

        Usuario? usuario = null;

        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            if (usuario is null)
            {
                usuario = new Usuario
                {
                    Id = reader.GetInt32(reader.GetOrdinal("Id")),
                    NombreCompleto = reader.GetString(reader.GetOrdinal("NombreCompleto")),
                    Correo = reader.GetString(reader.GetOrdinal("Correo")),
                    PasswordHash = reader.GetString(reader.GetOrdinal("PasswordHash")),
                    Activo = reader.GetBoolean(reader.GetOrdinal("Activo")),
                    FechaCreacion = reader.GetDateTime(reader.GetOrdinal("FechaCreacion")),
                    Roles = new List<string>()
                };
            }

            int rolOrdinal = reader.GetOrdinal("RolNombre");
            if (!reader.IsDBNull(rolOrdinal))
            {
                string rolNombre = reader.GetString(rolOrdinal);
                if (!usuario.Roles.Contains(rolNombre))
                {
                    usuario.Roles.Add(rolNombre);
                }
            }
        }

        return usuario;
    }

    public async Task<Usuario?> ObtenerPorIdConRolesAsync(int id)
    {
        const string sql = @"
            SELECT
                u.Id,
                u.NombreCompleto,
                u.Correo,
                u.PasswordHash,
                u.Activo,
                u.FechaCreacion,
                r.Nombre AS RolNombre
            FROM dbo.usuarios u
            LEFT JOIN dbo.usuario_detalle ud ON ud.UsuarioId = u.Id
            LEFT JOIN dbo.roles r ON r.Id = ud.RolId AND r.Activo = 1
            WHERE u.Id = @Id;";

        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;

        Usuario? usuario = null;

        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            if (usuario is null)
            {
                usuario = new Usuario
                {
                    Id = reader.GetInt32(reader.GetOrdinal("Id")),
                    NombreCompleto = reader.GetString(reader.GetOrdinal("NombreCompleto")),
                    Correo = reader.GetString(reader.GetOrdinal("Correo")),
                    PasswordHash = reader.GetString(reader.GetOrdinal("PasswordHash")),
                    Activo = reader.GetBoolean(reader.GetOrdinal("Activo")),
                    FechaCreacion = reader.GetDateTime(reader.GetOrdinal("FechaCreacion")),
                    Roles = new List<string>()
                };
            }

            int rolOrdinal = reader.GetOrdinal("RolNombre");
            if (!reader.IsDBNull(rolOrdinal))
            {
                string rolNombre = reader.GetString(rolOrdinal);
                if (!usuario.Roles.Contains(rolNombre))
                {
                    usuario.Roles.Add(rolNombre);
                }
            }
        }

        return usuario;
    }

    public async Task<bool> ExisteCorreoAsync(string correo)
    {
        const string sql = @"
            SELECT COUNT(1)
            FROM dbo.usuarios
            WHERE Correo = @Correo;";

        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@Correo", SqlDbType.NVarChar, 180).Value = correo.Trim();

        object? result = await command.ExecuteScalarAsync();
        return Convert.ToInt32(result) > 0;
    }

    public async Task<int> CrearUsuarioAsync(Usuario usuario)
    {
        const string sql = @"
            INSERT INTO dbo.usuarios (NombreCompleto, Correo, PasswordHash, Activo)
            OUTPUT INSERTED.Id
            VALUES (@NombreCompleto, @Correo, @PasswordHash, @Activo);";

        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@NombreCompleto", SqlDbType.NVarChar, 150).Value = usuario.NombreCompleto.Trim();
        command.Parameters.Add("@Correo", SqlDbType.NVarChar, 180).Value = usuario.Correo.Trim();
        command.Parameters.Add("@PasswordHash", SqlDbType.NVarChar, 255).Value = usuario.PasswordHash;
        command.Parameters.Add("@Activo", SqlDbType.Bit).Value = usuario.Activo;

        object? insertedId = await command.ExecuteScalarAsync();
        return Convert.ToInt32(insertedId);
    }

    public async Task AsignarRolAsync(int usuarioId, string nombreRol)
    {
        const string sql = @"
            INSERT INTO dbo.usuario_detalle (UsuarioId, RolId)
            SELECT @UsuarioId, r.Id
            FROM dbo.roles r
            WHERE r.Nombre = @NombreRol
              AND r.Activo = 1
              AND NOT EXISTS (
                  SELECT 1
                  FROM dbo.usuario_detalle ud
                  WHERE ud.UsuarioId = @UsuarioId AND ud.RolId = r.Id
              );";

        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;
        command.Parameters.Add("@NombreRol", SqlDbType.NVarChar, 50).Value = nombreRol.Trim();

        int rowsAffected = await command.ExecuteNonQueryAsync();
        if (rowsAffected == 0)
        {
            
            const string checkRolSql = "SELECT COUNT(1) FROM dbo.roles WHERE Nombre = @NombreRol AND Activo = 1;";
            await using var checkCmd = new SqlCommand(checkRolSql, connection);
            checkCmd.Parameters.Add("@NombreRol", SqlDbType.NVarChar, 50).Value = nombreRol.Trim();
            int rolExiste = Convert.ToInt32(await checkCmd.ExecuteScalarAsync());
            if (rolExiste == 0)
            {
                throw new InvalidOperationException($"El rol '{nombreRol}' no existe o está inactivo.");
            }
        }
    }

    public async Task<List<string>> ObtenerRolesPorUsuarioIdAsync(int usuarioId)
    {
        const string sql = @"
            SELECT r.Nombre
            FROM dbo.usuario_detalle ud
            INNER JOIN dbo.roles r ON r.Id = ud.RolId
            WHERE ud.UsuarioId = @UsuarioId
              AND r.Activo = 1;";

        await using var connection = _conexionBD.ObtenerConexion();
        await connection.OpenAsync();

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.Add("@UsuarioId", SqlDbType.Int).Value = usuarioId;

        var roles = new List<string>();
        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            roles.Add(reader.GetString(0));
        }

        return roles;
    }
}