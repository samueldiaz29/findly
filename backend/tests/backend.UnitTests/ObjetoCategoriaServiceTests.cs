using backend.Models;
using backend.Repositories;
using backend.Services.impl;
using Moq;
using Xunit;

namespace backend.UnitTests;

public sealed class ObjetoCategoriaServiceTests
{
    private readonly Mock<IObjetoCategoriaRepository> _repository = new();
    private ObjetoCategoriaServiceImpl CreateService() => new(_repository.Object);

    [Fact]
    public async Task FindById_WhenMissing_ReturnsFailure()
    {
        _repository.Setup(repo => repo.FindById(12)).ReturnsAsync((ObjetoCategoria?)null);

        var result = await CreateService().FindById(12);

        Assert.False(result.Success);
        Assert.Contains("12", result.Message);
    }

    [Fact]
    public async Task Update_WhenEntityExists_PreservesOmittedValues()
    {
        var existing = new ObjetoCategoria { Id = 5, Nombre = "Electrónica", Descripcion = "General" };
        _repository.Setup(repo => repo.FindById(5)).ReturnsAsync(existing);
        _repository.Setup(repo => repo.Update(existing)).ReturnsAsync(true);

        var result = await CreateService().Update(5, new ObjetoCategoria { Nombre = null!, Descripcion = "Accesorios" });

        Assert.True(result.Success);
        Assert.Equal("Electrónica", existing.Nombre);
        Assert.Equal("Accesorios", existing.Descripcion);
        _repository.Verify(repo => repo.Update(existing), Times.Once);
    }

    [Fact]
    public async Task DeleteById_WhenRepositoryCannotDelete_ReturnsFailure()
    {
        _repository.Setup(repo => repo.DeleteById(8)).ReturnsAsync(false);

        var result = await CreateService().DeleteById(8);

        Assert.False(result.Success);
        Assert.False(result.Data);
    }
}
