using Microsoft.Data.SqlClient;
using Xunit;

namespace backend.IntegrationTests;

public sealed class SqlServerConnectionTests
{
    [Fact]
    public async Task TestDatabaseCanAuthenticateAndExecuteQuery()
    {
        var connectionString = Environment.GetEnvironmentVariable("TEST_DATABASE_CONNECTION_STRING");
        Assert.False(string.IsNullOrWhiteSpace(connectionString),
            "TEST_DATABASE_CONNECTION_STRING must be configured for SQL integration tests.");

        var builder = new SqlConnectionStringBuilder(connectionString)
        {
            ConnectTimeout = 8,
            ApplicationName = "Findly CI integration test"
        };

        await using var connection = new SqlConnection(builder.ConnectionString);
        await connection.OpenAsync();
        await using var command = new SqlCommand("SELECT 1", connection) { CommandTimeout = 5 };
        Assert.Equal(1, await command.ExecuteScalarAsync());

        await using var resourcesCommand = new SqlCommand(
            "SELECT TOP (0) Id, Nombre, Descripcion FROM objeto_estado; " +
            "SELECT TOP (0) Id, Nombre, Descripcion FROM objeto_categoria;",
            connection)
        {
            CommandTimeout = 5
        };
        await resourcesCommand.ExecuteNonQueryAsync();
    }
}
