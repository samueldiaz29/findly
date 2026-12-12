using System.Security.Claims;
using backend.DTOs;
using backend.DTOs.request;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.StaticFiles;

namespace backend.Controllers;

[Route("api/v1/objetos")]
[ApiController]
public class ObjetoController : ControllerBase
{
    private readonly IObjetoService _objetoService;
    private readonly IWebHostEnvironment _environment;

    public ObjetoController(IObjetoService objetoService, IWebHostEnvironment environment)
    {
        _objetoService = objetoService;
        _environment = environment;
    }

    [HttpPost("imagenes")]
    [Authorize(Roles = "Admin")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage([FromForm] IFormFile imagen, CancellationToken cancellationToken)
    {
        if (imagen is null || imagen.Length == 0)
            return BadRequest(ApiResponse<object>.Fail("Selecciona una imagen válida."));
        if (imagen.Length > 5 * 1024 * 1024)
            return BadRequest(ApiResponse<object>.Fail("La imagen no puede superar 5 MB."));

        var extensionsByType = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["image/jpeg"] = ".jpg",
            ["image/png"] = ".png",
            ["image/webp"] = ".webp",
            ["image/gif"] = ".gif"
        };
        if (!extensionsByType.TryGetValue(imagen.ContentType, out var extension))
            return BadRequest(ApiResponse<object>.Fail("Formato no permitido. Usa JPG, PNG, WEBP o GIF."));

        var uploadDirectory = Path.Combine(_environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot"), "uploads", "objetos");
        Directory.CreateDirectory(uploadDirectory);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadDirectory, fileName);
        await using (var stream = System.IO.File.Create(filePath))
            await imagen.CopyToAsync(stream, cancellationToken);
        var forwardedProto = Request.Headers["X-Forwarded-Proto"].FirstOrDefault();
        var scheme = string.Equals(forwardedProto, "https", StringComparison.OrdinalIgnoreCase)
            ? "https"
            : Request.Scheme;
        var url = $"{scheme}://{Request.Host}/uploads/objetos/{fileName}";
        return Ok(ApiResponse<object>.Ok(new { imagenUrl = url }));
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] int? categoriaId, [FromQuery] int? estadoId, [FromQuery] string? texto)
    {
        if (categoriaId is <= 0)
            return BadRequest(ApiResponse<List<Objeto>>.Fail("categoriaId debe ser mayor que cero."));
        if (estadoId is <= 0)
            return BadRequest(ApiResponse<List<Objeto>>.Fail("estadoId debe ser mayor que cero."));

        var response = await _objetoService.BuscarDisponiblesAsync(categoriaId, estadoId, texto);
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
