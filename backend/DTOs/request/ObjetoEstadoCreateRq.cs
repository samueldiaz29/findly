using System;
using System.ComponentModel.DataAnnotations;
using backend.Models;

namespace backend.DTOs.request;

public class ObjetoEstadoCreateRq
{
    [Required(ErrorMessage = "El nombre es obligatorio")]
    [StringLength(100)]
    public string Nombre { get; set; } = string.Empty;

    [StringLength(255)]
    public string? Descripcion { get; set; }
}
