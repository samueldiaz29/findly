using backend.DTOs;
using backend.DTOs.request;
using backend.DTOs.response;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[Route("api/v1/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register([FromBody] RegisterRq request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<AuthRs>.Fail("Datos de registro inválidos."));
        }

        var response = await _authService.RegisterAsync(request);
        if (!response.Success)
        {
            return Conflict(response);
        }

        return StatusCode(StatusCodes.Status201Created, response);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRq request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<AuthRs>.Fail("Datos de inicio de sesión inválidos."));
        }

        var response = await _authService.LoginAsync(request);
        if (!response.Success)
        {
            return Unauthorized(response);
        }

        return Ok(response);
    }
}