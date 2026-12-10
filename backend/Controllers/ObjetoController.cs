using System.Security.Claims;
using backend.DTOs;
using backend.DTOs.request;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[Route("api/v1/objetos")]
[ApiController]
public class ObjetoController : ControllerBase
{
    private readonly IObjetoService _objetoService;

    public ObjetoController(IObjetoService objetoService) => _objetoService = objetoService;

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] int? categoriaId, [FromQuery] string? texto)
    {
        if (categoriaId is <= 0)
            return BadRequest(ApiResponse<List<Objeto>>.Fail("categoriaId debe ser mayor que cero."));

        var response = await _objetoService.BuscarDisponiblesAsync(categoriaId, texto);
        if (!response.Success)
            return StatusCode(StatusCodes.Status500InternalServerError, response);
        return Ok(response);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] ObjetoRq request)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out int usuarioId))
            return Unauthorized(ApiResponse<Objeto>.Fail("El token no contiene un identificador de usuario válido."));

        var objeto = new Objeto
        {
            Titulo = request.Titulo,
            Descripcion = request.Descripcion,
            LugarHallazgo = request.LugarHallazgo,
            FechaHallazgo = request.FechaHallazgo!.Value,
            ImagenUrl = request.ImagenUrl,
            CategoriaId = request.CategoriaId,
            RegistradoPorUsuarioId = usuarioId
        };

        var response = await _objetoService.CrearAsync(objeto);
        if (!response.Success)
        {
            if (response.Message.Contains("categoría", StringComparison.OrdinalIgnoreCase))
                return BadRequest(response);
            return StatusCode(StatusCodes.Status500InternalServerError, response);
        }

        return CreatedAtAction(nameof(GetAll), new { categoriaId = objeto.CategoriaId }, response);
    }
}
