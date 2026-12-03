using System;
using Microsoft.Data.SqlClient;

namespace backend.Data;

public class ConexionBD
{
    private readonly IConfiguration _configuration;

    public ConexionBD(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public SqlConnection ObtenerConexion()
    {
        string cadena = _configuration
            .GetConnectionString("ConexionSQL")
            ?? throw new InvalidOperationException("La cadena de conexión 'ConexionSQL' no está configurada.");

        return new SqlConnection(cadena);
    }
}
