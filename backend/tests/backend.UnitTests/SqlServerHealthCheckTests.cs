using backend.Data;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Moq;
using Xunit;

namespace backend.UnitTests;

public sealed class SqlServerHealthCheckTests
{
    [Fact]
    public async Task CheckHealthAsync_WhenProbeSucceeds_ReturnsHealthy()
    {
        var probe = new Mock<ISqlServerHealthProbe>();
        probe.Setup(item => item.CheckAsync(It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);

        var result = await new SqlServerHealthCheck(probe.Object)
            .CheckHealthAsync(new HealthCheckContext());

        Assert.Equal(HealthStatus.Healthy, result.Status);
    }

    [Fact]
    public async Task CheckHealthAsync_WhenProbeFails_ReturnsGenericUnhealthyResult()
    {
        var probe = new Mock<ISqlServerHealthProbe>();
        probe.Setup(item => item.CheckAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("sensitive detail"));

        var result = await new SqlServerHealthCheck(probe.Object)
            .CheckHealthAsync(new HealthCheckContext());

        Assert.Equal(HealthStatus.Unhealthy, result.Status);
        Assert.Equal("Database is unavailable.", result.Description);
        Assert.DoesNotContain("sensitive", result.Description);
    }
}
