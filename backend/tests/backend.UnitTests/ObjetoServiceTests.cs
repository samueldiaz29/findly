using System.Security.Claims;
using backend.Controllers;
using backend.Models;
using backend.Repositories;
using backend.Services;
using backend.Services.impl;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;

namespace backend.UnitTests;

public sealed class ObjetoServiceTests
{
    private readonly Mock<IObjetoRepository> _repository = new();
    private ObjetoServiceImpl CreateService() => new(_repository.Object);

    [Fact]
    public async Task BuscarDisponibles_WhenAdminAndEstadoNull_ReturnsAllStatesWithoutForcingPerdido()
    {
        var expected = new List<Objeto>
        {
            new() { Id = 1, Titulo = "Llaves", EstadoId = 2, EstadoNombre = "Reservado" },
            new() { Id = 2, Titulo = "Cartera", EstadoId = 3, EstadoNombre = "Entregado" }
        };
        _repository.Setup(repo => repo.BuscarAsync(null, null, null)).ReturnsAsync(expected);

        var result = await CreateService().BuscarDisponiblesAsync(null, null, null, esAdmin: true);

        Assert.True(result.Success);
        Assert.Equal(2, result.Data.Count);
        _repository.Verify(repo => repo.ObtenerEstadoIdAsync(It.IsAny<string>()), Times.Never);
        _repository.Verify(repo => repo.BuscarAsync(null, null, null), Times.Once);
    }

    [Fact]
    public async Task BuscarDisponibles_WhenNotAdmin_ForcesPerdidoEstadoId()
    {
        _repository.Setup(repo => repo.ObtenerEstadoIdAsync("Perdido")).ReturnsAsync(1);
        _repository.Setup(repo => repo.BuscarAsync(null, 1, null)).ReturnsAsync([]);

        var result = await CreateService().BuscarDisponiblesAsync(null, 2, null, esAdmin: false);

        Assert.True(result.Success);
        _repository.Verify(repo => repo.BuscarAsync(null, 1, null), Times.Once);
    }

    [Fact]
    public async Task ObjetosController_GetAll_TreatsLowercaseAdminRoleAsAdmin()
    {
        var service = new Mock<IObjetoService>();
        service.Setup(s => s.BuscarDisponiblesAsync(null, null, null, true))
            .ReturnsAsync(backend.DTOs.ApiResponse<List<Objeto>>.Ok([]));
        var env = new Mock<IWebHostEnvironment>();
        var controller = new ObjetosController(service.Object, env.Object)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role, "admin")], "Bearer"))
                }
            }
        };

        var actionResult = await controller.GetAll(null, null, null);

        Assert.IsType<OkObjectResult>(actionResult);
        service.Verify(s => s.BuscarDisponiblesAsync(null, null, null, true), Times.Once);
    }
}
