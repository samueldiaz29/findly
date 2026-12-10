using backend.DTOs;
using backend.Models;
using backend.Repositories;

namespace backend.Services.impl;

public class ObjetoServiceImpl : IObjetoService
{
    private readonly IObjetoRepository _objetoRepository;

    public ObjetoServiceImpl(IObjetoRepository objetoRepository) => _objetoRepository = objetoRepository;

    public async Task<ApiResponse<Objeto>> CrearAsync(Objeto objeto)
    {
        if (!await _objetoRepository.CategoriaExisteActivaAsync(objeto.CategoriaId))
            return ApiResponse<Objeto>.Fail("La categoría indicada no existe o está inactiva.");

        int? estadoPerdidoId = await _objetoRepository.ObtenerEstadoIdAsync("Perdido");
        if (estadoPerdidoId is null)
            return ApiResponse<Objeto>.Fail("No está configurado el estado inicial Perdido.");

        objeto.EstadoId = estadoPerdidoId.Value;
        objeto.EstadoNombre = "Perdido";
        int? id = await _objetoRepository.CrearAsync(objeto);
        if (id is null)
            return ApiResponse<Objeto>.Fail("No se pudo registrar el objeto. Verifique la categoría y el estado inicial.");

        objeto.Id = id.Value;
        objeto.FechaRegistro = DateTime.UtcNow;
        return ApiResponse<Objeto>.Ok(objeto, "Objeto registrado correctamente.");
    }

    public async Task<ApiResponse<List<Objeto>>> BuscarDisponiblesAsync(int? categoriaId, int? estadoId, string? texto)
    {
        if (estadoId is null)
        {
            estadoId = await _objetoRepository.ObtenerEstadoIdAsync("Perdido");
            if (estadoId is null)
                return ApiResponse<List<Objeto>>.Fail("No está configurado el estado Perdido.");
        }

        var objetos = await _objetoRepository.BuscarAsync(categoriaId, estadoId, texto);
        return ApiResponse<List<Objeto>>.Ok(objetos);
    }
}
