using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.request;

public sealed class EntregaRq
{
    [Required, StringLength(150)]
    public string NombreReceptor { get; init; } = "";
    [Required, StringLength(50)]
    public string DocumentoReceptor { get; init; } = "";
}
