using backend.Models;

namespace backend.Repositories;

public interface IUsuarioRepository
{
    Task<Usuario?> ObtenerPorCorreoConRolesAsync(string correo);
    Task<Usuario?> ObtenerPorIdConRolesAsync(int id);
    Task<bool> ExisteCorreoAsync(string correo);
    Task<int> CrearUsuarioAsync(Usuario usuario);
    Task AsignarRolAsync(int usuarioId, string nombreRol);
    Task<List<string>> ObtenerRolesPorUsuarioIdAsync(int usuarioId);
}