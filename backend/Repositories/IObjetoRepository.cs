using backend.DTOs.request;
using backend.Models;

namespace backend.Repositories;

public interface IObjetoRepository
{
    Task<int?> CrearAsync(Objeto objeto);
    Task<bool> CategoriaExisteActivaAsync(int categoriaId);
    Task<List<Objeto>> BuscarAsync(int? categoriaId, int? estadoId, string? texto);
    Task<int?> ObtenerEstadoIdAsync(string nombre);
    Task<List<Objeto>> Listar(string? estado, int? reservadoPor, CancellationToken ct);
    Task<Objeto?> ObtenerDetalleAsync(int id, int? usuarioId, bool esAdmin, CancellationToken ct);
    Task<Objeto?> Reservar(int id, int usuarioId, CancellationToken ct);
    Task<int> Entregar(int id, int usuarioId, EntregaRq entrega, CancellationToken ct);
    Task<int> Eliminar(int id, CancellationToken ct);
}
