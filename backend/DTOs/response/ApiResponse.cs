using System;

namespace backend.DTOs;

public class ApiResponse<T>
{
    public bool Success { get; set; }
    public string Message { get; set; }
    public DateTime DateTime { get; set; }
    public T Data { get; set; }

    public static ApiResponse<T> Ok(T data, string message = "Operación exitosa")
    {
        return new ApiResponse<T>
        {
            Success = true,
            Message = message,
            DateTime = DateTime.UtcNow,
            Data = data
        };
    }

    public static ApiResponse<T> Fail(
        string message)
    {
        return new ApiResponse<T>
        {
            Success = false,
            Message = message,
            DateTime = DateTime.UtcNow,
            Data = default,
        };
    }
}

