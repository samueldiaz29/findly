using backend.DTOs;
using backend.Models;

namespace backend.Services.impl;

public interface IObjetoCategoriaService
{
    Task<ApiResponse<List<ObjetoCategoria>>> FindAll();
    Task<ApiResponse<ObjetoCategoria>> FindById(int id);
    Task<ApiResponse<ObjetoCategoria>> Create(ObjetoCategoria item);
    Task<ApiResponse<bool>> Update(int id, ObjetoCategoria item);
    Task<ApiResponse<bool>> DeleteById(int id);
}
