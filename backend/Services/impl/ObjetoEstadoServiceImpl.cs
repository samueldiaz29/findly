using System;
using backend.DTOs;
using backend.Models;
using backend.Repositories;

namespace backend.Services.impl;

public class ObjetoEstadoServiceImpl : IObjetoEstadoService
{
    private readonly IObjetoEstadoRepository _objetoEstadoRepository;

    public ObjetoEstadoServiceImpl(IObjetoEstadoRepository objetoEstadoRepository)
    {
        _objetoEstadoRepository = objetoEstadoRepository;
    }

    public async Task<ApiResponse<ObjetoEstado>> Create(ObjetoEstado item)
    {
        ObjetoEstado estado = await _objetoEstadoRepository.Create(item);
        return ApiResponse<ObjetoEstado>.Ok(estado, "Estado creado correctamente");
    }

    public async Task<ApiResponse<bool>> DeleteById(int id)
    {
        bool deleted = await _objetoEstadoRepository.DeleteById(id);

        if (!deleted)
            return ApiResponse<bool>.Fail($"Error al eliminar el estado con id {id}");

        return ApiResponse<bool>.Ok(deleted, "Estado eliminado correctamente");
    }

    public async Task<ApiResponse<List<ObjetoEstado>>> FindAll()
    {
        List<ObjetoEstado> lista = await _objetoEstadoRepository.FindAll();
        return ApiResponse<List<ObjetoEstado>>.Ok(lista);
    }

    public async Task<ApiResponse<ObjetoEstado>?> FindById(int id)
    {
        ObjetoEstado? estado = await _objetoEstadoRepository.FindById(id);
        if (estado == null)
        {
            return ApiResponse<ObjetoEstado>.Fail($"Estado con id {id} no ha sido encontrado");
        }

        return ApiResponse<ObjetoEstado>.Ok(estado);
    }

    public async Task<ApiResponse<bool>> Update(int id, ObjetoEstado item)
    {
        ObjetoEstado? estado = await _objetoEstadoRepository.FindById(id);
        if (estado == null)
        {
            return ApiResponse<bool>.Fail($"Estado con id {id} no ha sido encontrado");
        }
        estado.Descripcion = item.Descripcion ?? estado.Descripcion;
        estado.Nombre = item.Nombre ?? estado.Nombre;

        var isUpdatedStatus = await _objetoEstadoRepository.Update(estado);
        if (!isUpdatedStatus)
            return ApiResponse<bool>.Fail($"Error al actualizar estado con id {id}");

        return ApiResponse<bool>.Ok(isUpdatedStatus, "Estado actualizado correctamente");
    }
}
