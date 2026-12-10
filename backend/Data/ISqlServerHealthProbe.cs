namespace backend.Data;

public interface ISqlServerHealthProbe
{
    Task CheckAsync(CancellationToken cancellationToken);
}
