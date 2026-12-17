using backend.DTOs;
using backend.DTOs.request;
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

    public async Task<ApiResponse<List<Objeto>>> BuscarDisponiblesAsync(int? categoriaId, int? estadoId, string? texto, bool esAdmin)
    {
        if (!esAdmin)
        {
            estadoId = await _objetoRepository.ObtenerEstadoIdAsync("Perdido");
            if (estadoId is null)
                return ApiResponse<List<Objeto>>.Fail("No está configurado el estado Perdido.");
        }

        var objetos = await _objetoRepository.BuscarAsync(categoriaId, estadoId, texto);
        return ApiResponse<List<Objeto>>.Ok(objetos);
    }

    public async Task<ApiResponse<List<Objeto>>> Listar(string? estado, int? reservadoPor, CancellationToken ct) =>
        ApiResponse<List<Objeto>>.Ok(await _objetoRepository.Listar(estado, reservadoPor, ct));

    public async Task<ApiResponse<Objeto>> ObtenerDetalleAsync(int id, int? usuarioId, bool esAdmin, CancellationToken ct)
    {
        var objeto = await _objetoRepository.ObtenerDetalleAsync(id, usuarioId, esAdmin, ct);
        return objeto is null ? ApiResponse<Objeto>.Fail("El objeto no está disponible.")
            : ApiResponse<Objeto>.Ok(objeto);
    }

    public async Task<ApiResponse<Objeto>> Reservar(int id, int usuarioId, CancellationToken ct)
    {
        var objeto = await _objetoRepository.Reservar(id, usuarioId, ct);
        return objeto is null ? ApiResponse<Objeto>.Fail("El objeto ya no está disponible.")
            : ApiResponse<Objeto>.Ok(objeto, "Objeto reservado por 24 horas.");
    }

    public async Task<ApiResponse<bool>> Entregar(int id, int usuarioId, EntregaRq entrega, CancellationToken ct) =>
        await _objetoRepository.Entregar(id, usuarioId, entrega, ct) == 1
        ? ApiResponse<bool>.Ok(true, "Entrega registrada.")
        : ApiResponse<bool>.Fail("El objeto no está disponible para registrar la entrega.");

    public async Task<ApiResponse<bool>> Eliminar(int id, CancellationToken ct) =>
        await _objetoRepository.Eliminar(id, ct) == 1 ? ApiResponse<bool>.Ok(true, "Objeto retirado del catálogo.")
            : ApiResponse<bool>.Fail("El objeto no existe o ya fue retirado.");
}
