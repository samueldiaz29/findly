using backend.DTOs;
using backend.DTOs.request;
using backend.Models;

namespace backend.Services;

public interface IObjetoService
{
    Task<ApiResponse<Objeto>> CrearAsync(Objeto objeto);
    Task<ApiResponse<List<Objeto>>> BuscarDisponiblesAsync(int? categoriaId, int? estadoId, string? texto, bool esAdmin);
    Task<ApiResponse<List<Objeto>>> Listar(string? estado, int? reservadoPor, CancellationToken ct);
    Task<ApiResponse<Objeto>> ObtenerDetalleAsync(int id, int? usuarioId, bool esAdmin, CancellationToken ct);
    Task<ApiResponse<Objeto>> Reservar(int id, int usuarioId, CancellationToken ct);
    Task<ApiResponse<bool>> Entregar(int id, int usuarioId, EntregaRq entrega, CancellationToken ct);
    Task<ApiResponse<bool>> Eliminar(int id, CancellationToken ct);
}
