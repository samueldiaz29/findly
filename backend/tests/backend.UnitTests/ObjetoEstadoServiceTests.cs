using backend.DTOs;
using backend.Models;
using backend.Repositories;
using backend.Services.impl;
using Moq;
using Xunit;

namespace backend.UnitTests;

public sealed class ObjetoEstadoServiceTests
{
    private readonly Mock<IObjetoEstadoRepository> _repository = new();
    private ObjetoEstadoServiceImpl CreateService() => new(_repository.Object);

    [Fact]
    public async Task FindById_WhenMissing_ReturnsFailure()
    {
        _repository.Setup(repo => repo.FindById(42)).ReturnsAsync((ObjetoEstado?)null);

        var result = await CreateService().FindById(42);

        Assert.NotNull(result);
        Assert.False(result.Success);
        Assert.Contains("42", result.Message);
    }

    [Fact]
    public async Task FindById_WhenPresent_ReturnsEntity()
    {
        var entity = new ObjetoEstado { Id = 7, Nombre = "Perdido" };
        _repository.Setup(repo => repo.FindById(7)).ReturnsAsync(entity);

        var result = await CreateService().FindById(7);

        Assert.NotNull(result);
        Assert.True(result.Success);
        Assert.Same(entity, result.Data);
    }

    [Fact]
    public async Task Update_WhenRepositoryUpdates_UsesPersistedEntity()
    {
        var existing = new ObjetoEstado { Id = 3, Nombre = "Nuevo", Descripcion = "Antes" };
        _repository.Setup(repo => repo.FindById(3)).ReturnsAsync(existing);
        _repository.Setup(repo => repo.Update(existing)).ReturnsAsync(true);

        var result = await CreateService().Update(3, new ObjetoEstado { Nombre = "Usado", Descripcion = null! });

        Assert.True(result.Success);
        Assert.True(result.Data);
        Assert.Equal("Usado", existing.Nombre);
        Assert.Equal("Antes", existing.Descripcion);
    }

    [Fact]
    public async Task DeleteById_WhenRepositoryCannotDelete_ReturnsFailure()
    {
        _repository.Setup(repo => repo.DeleteById(9)).ReturnsAsync(false);

        var result = await CreateService().DeleteById(9);

        Assert.False(result.Success);
        Assert.False(result.Data);
    }
}
