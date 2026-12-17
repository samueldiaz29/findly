namespace backend.Models;

public class Objeto
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public string LugarHallazgo { get; set; } = string.Empty;
    public DateTime FechaHallazgo { get; set; }
    public string? ImagenUrl { get; set; }
    public int CategoriaId { get; set; }
    public string CategoriaNombre { get; set; } = string.Empty;
    public int EstadoId { get; set; }
    public string EstadoNombre { get; set; } = string.Empty;
    public int RegistradoPorUsuarioId { get; set; }
    public DateTime FechaRegistro { get; set; }
    public DateTime? FechaExpiracionReserva { get; set; }
    public string? ReservadoPor { get; set; }
    public string? NombreReceptor { get; set; }
    public DateTime? FechaEntrega { get; set; }
    public string? EntregadoPor { get; set; }
}
