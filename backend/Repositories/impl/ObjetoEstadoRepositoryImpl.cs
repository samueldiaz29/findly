using System;
using System.Data;
using backend.Data;
using backend.Models;
using Microsoft.Data.SqlClient;

namespace backend.Repositories.impl;

public class ObjetoEstadoRepositoryImpl : IObjetoEstadoRepository
{
    private readonly ConexionBD _conexionBd;

    public ObjetoEstadoRepositoryImpl(ConexionBD conexionBd)
    {
        _conexionBd = conexionBd;
    }

    public async Task<ObjetoEstado> Create(ObjetoEstado item)
    {
        using SqlConnection conexion = _conexionBd.ObtenerConexion();
        await conexion.OpenAsync();
        string query = @"
            INSERT INTO objeto_estado (Nombre, Descripcion) OUTPUT INSERTED.Id VALUES (@Nombre, @Descripcion)
        ";
        using SqlCommand command = new(query, conexion);
        command.Parameters.Add("@Nombre", SqlDbType.VarChar, 100).Value = item.Nombre;
        command.Parameters.Add("@Descripcion", SqlDbType.VarChar, 250).Value = item.Descripcion;

        int generatedId = Convert.ToInt32(await command.ExecuteScalarAsync());
        item.Id = generatedId;

        return item;
    }

    public async Task<bool> DeleteById(int id)
    {
        using SqlConnection connection = _conexionBd.ObtenerConexion();
        await connection.OpenAsync();
        string query = @"DELETE FROM objeto_estado WHERE Id = @Id";
        using SqlCommand command = new(query, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
        return await command.ExecuteNonQueryAsync() > 0;
    }

    public async Task<List<ObjetoEstado>> FindAll()
    {
        List<ObjetoEstado> status = new();
        using SqlConnection conexion = _conexionBd.ObtenerConexion();
        await conexion.OpenAsync();
        string query = "SELECT Id, Nombre, Descripcion FROM objeto_estado";
        using SqlCommand command = new(query, conexion);
        using SqlDataReader reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            ObjetoEstado objectStatus = new()
            {
                Id = Convert.ToInt32(reader["Id"]),
                Nombre = reader["Nombre"].ToString(),
                Descripcion = reader["Descripcion"].ToString()
            };

            status.Add(objectStatus);
        }
        return status;
    }

    public async Task<ObjetoEstado?> FindById(int id)
    {
        using SqlConnection conexion = _conexionBd.ObtenerConexion();
        await conexion.OpenAsync();
        string query = "SELECT Nombre, Descripcion FROM objeto_estado WHERE Id = @Id";
        using SqlCommand command = new(query, conexion);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
        using SqlDataReader reader = await command.ExecuteReaderAsync();
        if (await reader.ReadAsync())
        {
            return new ObjetoEstado()
            {
                Id = id,
                Nombre = reader["Nombre"].ToString(),
                Descripcion = reader["Descripcion"].ToString()
            };
        }
        return null;
    }

    public async Task<bool> Update(ObjetoEstado item)
    {
        using SqlConnection connection = _conexionBd.ObtenerConexion();
        await connection.OpenAsync();
        string query = @"
            UPDATE objeto_estado SET Nombre = @Nombre, Descripcion = @Descripcion WHERE Id = @Id
        ";
        using SqlCommand command = new(query, connection);
        command.Parameters.Add("@Nombre", SqlDbType.VarChar, 100).Value = item.Nombre;
        command.Parameters.Add("@Descripcion", SqlDbType.VarChar, 250).Value = item.Descripcion;
        command.Parameters.Add("@Id", SqlDbType.Int).Value = item.Id;

        return await command.ExecuteNonQueryAsync() > 0;
    }
}
