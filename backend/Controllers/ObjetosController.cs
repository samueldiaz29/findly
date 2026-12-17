using System.Security.Claims;
using backend.DTOs;
using backend.DTOs.request;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/v1/objetos")]
public sealed class ObjetosController(IObjetoService servicio, IWebHostEnvironment environment) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? categoriaId, [FromQuery] int? estadoId, [FromQuery] string? texto)
    {
        if (categoriaId is <= 0)
            return BadRequest(ApiResponse<List<Objeto>>.Fail("categoriaId debe ser mayor que cero."));
        if (estadoId is <= 0)
            return BadRequest(ApiResponse<List<Objeto>>.Fail("estadoId debe ser mayor que cero."));

        var respuesta = await servicio.BuscarDisponiblesAsync(categoriaId, estadoId, texto, EsAdmin());
        if (!respuesta.Success)
            return StatusCode(StatusCodes.Status500InternalServerError, respuesta);
        return Ok(respuesta);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Crear([FromBody] ObjetoRq request)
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

        var respuesta = await servicio.CrearAsync(objeto);
        if (!respuesta.Success)
        {
            if (respuesta.Message.Contains("categoría", StringComparison.OrdinalIgnoreCase))
                return BadRequest(respuesta);
            return StatusCode(StatusCodes.Status500InternalServerError, respuesta);
        }

        return CreatedAtAction(nameof(GetAll), new { categoriaId = objeto.CategoriaId }, respuesta);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("imagenes")]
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

        var webRoot = environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot");
        var uploadDirectory = Path.Combine(webRoot, "uploads", "objetos");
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

    [AllowAnonymous]
    [HttpGet("{id:int:min(1)}")]
    public async Task<IActionResult> Detalle(int id, CancellationToken ct)
    {
        int? usuarioId = UsuarioId(out int usuario) ? usuario : null;
        var respuesta = await servicio.ObtenerDetalleAsync(id, usuarioId, EsAdmin(), ct);
        return respuesta.Success ? Ok(respuesta) : NotFound(respuesta);
    }

    [Authorize(Roles = "Admin,Cliente")]
    [HttpGet("reservas")]
    public async Task<IActionResult> Reservas(CancellationToken ct)
    {
        if (EsAdmin())
            return Ok(await servicio.Listar("Reservado", null, ct));

        if (!UsuarioId(out int usuario)) return Forbid();
        return Ok(await servicio.Listar("Reservado", usuario, ct));
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpGet("entregados")]
    public async Task<IActionResult> Entregados(CancellationToken ct) =>
        Ok(await servicio.Listar("Entregado", null, ct));

    [Authorize(Policy = "RequireCliente")]
    [HttpPost("{id:int:min(1)}/reservar")]
    public async Task<IActionResult> Reservar(int id, CancellationToken ct)
    {
        if (!UsuarioId(out int usuario)) return Forbid();
        var respuesta = await servicio.Reservar(id, usuario, ct);
        return respuesta.Success ? Ok(respuesta) : Conflict(respuesta);
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpPost("{id:int:min(1)}/entregar")]
    public async Task<IActionResult> Entregar(int id, EntregaRq entrega, CancellationToken ct)
    {
        if (!UsuarioId(out int usuario)) return Forbid();
        var respuesta = await servicio.Entregar(id, usuario, entrega, ct);
        return respuesta.Success ? Ok(respuesta) : Conflict(respuesta);
    }

    [Authorize(Policy = "RequireAdmin")]
    [HttpDelete("{id:int:min(1)}")]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        var respuesta = await servicio.Eliminar(id, ct);
        return respuesta.Success ? NoContent() : NotFound(respuesta);
    }

    private bool EsAdmin() =>
        User.IsInRole("Admin") ||
        User.Claims.Any(claim =>
            (claim.Type == ClaimTypes.Role || claim.Type == "role") &&
            string.Equals(claim.Value, "Admin", StringComparison.OrdinalIgnoreCase));

    private bool UsuarioId(out int id) =>
        int.TryParse(User.FindFirstValue("sub") ?? User.FindFirstValue(ClaimTypes.NameIdentifier), out id) && id > 0;
}
