using Microsoft.Data.SqlClient;

namespace backend.Data;

public sealed class SqlServerHealthProbe(ConexionBD conexionBd) : ISqlServerHealthProbe
{
    public async Task CheckAsync(CancellationToken cancellationToken)
    {
        await using var connection = conexionBd.ObtenerConexion();
        await connection.OpenAsync(cancellationToken);
        await using var command = new SqlCommand("SELECT 1", connection)
        {
            CommandTimeout = 5
        };
        await command.ExecuteScalarAsync(cancellationToken);
    }
}
