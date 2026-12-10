using System;
using System.Data;
using backend.Data;
using backend.Models;
using Microsoft.Data.SqlClient;

namespace backend.Repositories.impl;

public class ObjetoCategoriaRepositoryImpl : IObjetoCategoriaRepository
{
    private readonly ConexionBD _conexionBd;

    public ObjetoCategoriaRepositoryImpl(ConexionBD conexionBd)
    {
        _conexionBd = conexionBd;
    }

    public async Task<ObjetoCategoria> Create(ObjetoCategoria item)
    {
        using SqlConnection connection = _conexionBd.ObtenerConexion();
        await connection.OpenAsync();
        string query = "INSERT INTO objeto_categoria OUTPUT INSERTED.Id (Nombre, Descripcion) VALUES (@Nombre, @Descripcion)";
        using SqlCommand command = new(query, connection);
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
        string query = "UPDATE objeto_categoria SET Activo = 0 WHERE Id = @Id";
        using SqlCommand command = new(query, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
        return await command.ExecuteNonQueryAsync() > 0;
    }

    public async Task<List<ObjetoCategoria>> FindAll()
    {
        var categories = new List<ObjetoCategoria>();
        using SqlConnection connection = _conexionBd.ObtenerConexion();
        await connection.OpenAsync();
        string query = "SELECT Id, Nombre, Descripcion FROM objeto_categoria WHERE Activo = 1";
        using SqlCommand command = new(query, connection);
        using SqlDataReader reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            categories.Add(new ObjetoCategoria
            {
                Id = Convert.ToInt32(reader["Id"]),
                Nombre = reader["Nombre"].ToString(),
                Descripcion = reader["Descripcion"].ToString()
            });
        }

        return categories;
    }

    public async Task<ObjetoCategoria?> FindById(int id)
    {
        using SqlConnection connection = _conexionBd.ObtenerConexion();
        await connection.OpenAsync();
        string query = "SELECT Id, Nombre, Descripcion FROM objeto_categoria WHERE Id = @Id";
        using SqlCommand command = new(query, connection);
        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
        using SqlDataReader reader = await command.ExecuteReaderAsync();
        if (await reader.ReadAsync())
        {
            return new ObjetoCategoria
            {
                Id = Convert.ToInt32(reader["Id"]),
                Nombre = reader["Nombre"].ToString(),
                Descripcion = reader["Descripcion"].ToString()
            };
        }

        return null;
    }

    public async Task<bool> Update(ObjetoCategoria item)
    {
        using SqlConnection connection = _conexionBd.ObtenerConexion();
        await connection.OpenAsync();
        string query = "UPDATE objeto_categoria SET Nombre = @Nombre, Descripcion = @Descripcion WHERE Id = @Id";
        using SqlCommand command = new(query, connection);
        command.Parameters.Add("@Nombre", SqlDbType.VarChar, 100).Value = item.Nombre;
        command.Parameters.Add("@Descripcion", SqlDbType.VarChar, 250).Value = item.Descripcion;
        command.Parameters.Add("@Id", SqlDbType.Int).Value = item.Id;
        return await command.ExecuteNonQueryAsync() > 0;
    }
}
