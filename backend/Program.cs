using System.Text;
using backend.Data;
using backend.Repositories;
using backend.Repositories.impl;
using backend.Services;
using backend.Services.impl;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
//Dependecies Inyecction
builder.Services.AddScoped<IObjetoEstadoRepository, ObjetoEstadoRepositoryImpl>();
builder.Services.AddScoped<IObjetoEstadoService, ObjetoEstadoServiceImpl>();
builder.Services.AddScoped<IUsuarioRepository, UsuarioRepositoryImpl>();
builder.Services.AddScoped<IAuthService, AuthServiceImpl>();
builder.Services.AddScoped<IObjetoCategoriaRepository, ObjetoCategoriaRepositoryImpl>();
builder.Services.AddScoped<IObjetoCategoriaService, ObjetoCategoriaServiceImpl>();

//DB
builder.Services.AddScoped<ConexionBD>();
builder.Services.AddScoped<ISqlServerHealthProbe, SqlServerHealthProbe>();
builder.Services.AddHealthChecks()
    .AddCheck<SqlServerHealthCheck>("sql-server", tags: ["ready"]);

// Add services to the container.
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendLocalPolicy", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

string jwtKey = builder.Configuration["Jwt:Key"]
    ?? builder.Configuration["JWT_SECRET_KEY"]
    ?? "Findly_Super_Secret_Key_Change_In_Production_2026!";

string jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "FindlyApi";
string jwtAudience = builder.Configuration["Jwt:Audience"] ?? "FindlyClient";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireAdmin", policy => policy.RequireRole("Admin"));
    options.AddPolicy("RequireCliente", policy => policy.RequireRole("Cliente"));
});

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5173",
                "https://findly-front.vercel.app"
            )
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseRouting();

app.UseCors();

app.UseAuthentication();

app.UseCors("FrontendLocalPolicy");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health/live", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = _ => false,
    ResponseWriter = WriteHealthResponse
});
app.MapHealthChecks("/health/ready", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready"),
    ResponseWriter = WriteHealthResponse
});

app.Run();

static Task WriteHealthResponse(HttpContext context, Microsoft.Extensions.Diagnostics.HealthChecks.HealthReport report)
{
    context.Response.ContentType = "application/json";
    return context.Response.WriteAsJsonAsync(new { status = report.Status.ToString().ToLowerInvariant() });
}

public partial class Program { }
