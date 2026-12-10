namespace backend.DTOs.response;

public class AuthRs
{
    public string Token { get; set; } = string.Empty;
    public DateTime ExpirationUtc { get; set; }
    public UsuarioAuthDto Usuario { get; set; } = new();
}

public class UsuarioAuthDto
{
    public int Id { get; set; }
    public string NombreCompleto { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public List<string> Roles { get; set; } = new();
}