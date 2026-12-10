using backend.DTOs;
using backend.Models;

namespace backend.Services;

public interface IObjetoService
{
    Task<ApiResponse<Objeto>> CrearAsync(Objeto objeto);
    Task<ApiResponse<List<Objeto>>> BuscarDisponiblesAsync(int? categoriaId, int? estadoId, string? texto);
}
