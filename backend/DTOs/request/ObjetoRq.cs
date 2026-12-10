using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.request;

public class ObjetoRq
{
    [Required, StringLength(120, MinimumLength = 1)]
    public string Titulo { get; set; } = string.Empty;

    [Required, StringLength(600, MinimumLength = 1)]
    public string Descripcion { get; set; } = string.Empty;

    [Required, StringLength(150, MinimumLength = 1)]
    public string LugarHallazgo { get; set; } = string.Empty;

    [Required]
    public DateTime? FechaHallazgo { get; set; }

    [StringLength(500)]
    public string? ImagenUrl { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoriaId { get; set; }
}
