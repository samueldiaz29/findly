using backend.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Xunit;

namespace backend.UnitTests;

public sealed class HealthEndpointTests
{
    [Fact]
    public async Task LiveEndpoint_ReturnsHealthyWithoutProbingDatabase()
    {
        var probe = new Mock<ISqlServerHealthProbe>(MockBehavior.Strict);
        using var factory = new HealthApiFactory(probe.Object);

        using var response = await factory.CreateClient().GetAsync("/health/live");

        Assert.Equal(System.Net.HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("{\"status\":\"healthy\"}", await response.Content.ReadAsStringAsync());
        probe.Verify(item => item.CheckAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ReadyEndpoint_WhenDatabaseProbeSucceeds_ReturnsHealthy()
    {
        var probe = new Mock<ISqlServerHealthProbe>();
        probe.Setup(item => item.CheckAsync(It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        using var factory = new HealthApiFactory(probe.Object);

        using var response = await factory.CreateClient().GetAsync("/health/ready");

        Assert.Equal(System.Net.HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("{\"status\":\"healthy\"}", await response.Content.ReadAsStringAsync());
        probe.Verify(item => item.CheckAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ReadyEndpoint_WhenDatabaseProbeFails_Returns503WithoutDetails()
    {
        var probe = new Mock<ISqlServerHealthProbe>();
        probe.Setup(item => item.CheckAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("sensitive detail"));
        using var factory = new HealthApiFactory(probe.Object);

        using var response = await factory.CreateClient().GetAsync("/health/ready");
        var body = await response.Content.ReadAsStringAsync();

        Assert.Equal(System.Net.HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("{\"status\":\"unhealthy\"}", body);
        Assert.DoesNotContain("sensitive", body);
    }

    private sealed class HealthApiFactory(ISqlServerHealthProbe probe) : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<ISqlServerHealthProbe>();
                services.AddSingleton(probe);
            });
        }
    }
}
