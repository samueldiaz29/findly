using backend.DTOs;
using backend.DTOs.request;
using backend.DTOs.response;

namespace backend.Services;

public interface IAuthService
{
    Task<ApiResponse<AuthRs>> RegisterAsync(RegisterRq request);
    Task<ApiResponse<AuthRs>> LoginAsync(LoginRq request);
}