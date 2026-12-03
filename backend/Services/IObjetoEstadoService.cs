using System;
using backend.DTOs;
using backend.Models;

namespace backend.Services;

public interface IObjetoEstadoService
{
    Task<ApiResponse<List<ObjetoEstado>>> FindAll();
    Task<ApiResponse<ObjetoEstado>?> FindById(int id);
    Task<ApiResponse<ObjetoEstado>> Create(ObjetoEstado item);
    Task<ApiResponse<bool>> Update(int id, ObjetoEstado item);
    Task<ApiResponse<bool>> DeleteById(int id);
}
