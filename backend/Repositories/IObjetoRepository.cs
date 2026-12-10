using backend.Models;

namespace backend.Repositories;

public interface IObjetoRepository
{
    Task<int?> CrearAsync(Objeto objeto);
    Task<bool> CategoriaExisteActivaAsync(int categoriaId);
    Task<List<Objeto>> BuscarAsync(int? categoriaId, int? estadoId, string? texto);
    Task<int?> ObtenerEstadoIdAsync(string nombre);
}
