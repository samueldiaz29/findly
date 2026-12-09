using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using backend.DTOs;
using backend.DTOs.request;
using backend.DTOs.response;
using backend.Models;
using backend.Repositories;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace backend.Services.impl;

public class AuthServiceImpl : IAuthService
{
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IConfiguration _configuration;
    private readonly PasswordHasher<Usuario> _passwordHasher;

    public AuthServiceImpl(IUsuarioRepository usuarioRepository, IConfiguration configuration)
    {
        _usuarioRepository = usuarioRepository;
        _configuration = configuration;
        _passwordHasher = new PasswordHasher<Usuario>();
    }

    public async Task<ApiResponse<AuthRs>> RegisterAsync(RegisterRq request)
    {
        string correoNormalizado = request.Correo.Trim().ToLowerInvariant();

        if (await _usuarioRepository.ExisteCorreoAsync(correoNormalizado))
        {
            return ApiResponse<AuthRs>.Fail("Ya existe una cuenta registrada con ese correo electrónico.");
        }

        var nuevoUsuario = new Usuario
        {
            NombreCompleto = request.NombreCompleto.Trim(),
            Correo = correoNormalizado,
            Activo = true
        };

        nuevoUsuario.PasswordHash = _passwordHasher.HashPassword(nuevoUsuario, request.Password);

        int usuarioId = await _usuarioRepository.CrearUsuarioAsync(nuevoUsuario);
        await _usuarioRepository.AsignarRolAsync(usuarioId, "Cliente");

        var usuarioCreado = await _usuarioRepository.ObtenerPorIdConRolesAsync(usuarioId);
        if (usuarioCreado is null)
        {
            return ApiResponse<AuthRs>.Fail("No se pudo recuperar la información del usuario registrado.");
        }

        var authResponse = GenerarTokenRespuesta(usuarioCreado);
        return ApiResponse<AuthRs>.Ok(authResponse, "Usuario registrado correctamente con rol Cliente.");
    }

    public async Task<ApiResponse<AuthRs>> LoginAsync(LoginRq request)
    {
        string correoNormalizado = request.Correo.Trim().ToLowerInvariant();

        var usuario = await _usuarioRepository.ObtenerPorCorreoConRolesAsync(correoNormalizado);
        if (usuario is null || !usuario.Activo)
        {
            return ApiResponse<AuthRs>.Fail("Credenciales inválidas o cuenta inactiva.");
        }

        var verification = _passwordHasher.VerifyHashedPassword(usuario, usuario.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return ApiResponse<AuthRs>.Fail("Credenciales inválidas o cuenta inactiva.");
        }

        var authResponse = GenerarTokenRespuesta(usuario);
        return ApiResponse<AuthRs>.Ok(authResponse, "Inicio de sesión exitoso.");
    }

    private AuthRs GenerarTokenRespuesta(Usuario usuario)
    {
        string secretKey = _configuration["Jwt:Key"]
            ?? _configuration["JWT_SECRET_KEY"]
            ?? throw new InvalidOperationException("La clave JWT ('Jwt:Key') no está configurada.");

        string issuer = _configuration["Jwt:Issuer"] ?? "FindlyApi";
        string audience = _configuration["Jwt:Audience"] ?? "FindlyClient";
        int expirationHours = int.TryParse(_configuration["Jwt:ExpirationHours"], out int hrs) && hrs > 0
            ? hrs
            : 8;

        DateTime expirationUtc = DateTime.UtcNow.AddHours(expirationHours);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
            new(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, usuario.Correo),
            new(ClaimTypes.Email, usuario.Correo),
            new(ClaimTypes.Name, usuario.NombreCompleto)
        };

        foreach (string rol in usuario.Roles)
        {
            claims.Add(new Claim(ClaimTypes.Role, rol));
        }

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var tokenDescriptor = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expirationUtc,
            signingCredentials: credentials
        );

        string tokenString = new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);

        return new AuthRs
        {
            Token = tokenString,
            ExpirationUtc = expirationUtc,
            Usuario = new UsuarioAuthDto
            {
                Id = usuario.Id,
                NombreCompleto = usuario.NombreCompleto,
                Correo = usuario.Correo,
                Roles = usuario.Roles
            }
        };
    }
}