using backend.Data;
using backend.Repositories;
using backend.Repositories.impl;
using backend.Services;
using backend.Services.impl;

var builder = WebApplication.CreateBuilder(args);
//Dependecies Inyecction
builder.Services.AddScoped<IObjetoEstadoRepository, ObjetoEstadoRepositoryImpl>();
builder.Services.AddScoped<IObjetoEstadoService, ObjetoEstadoServiceImpl>();
builder.Services.AddScoped<IUsuarioRepository, UsuarioRepositoryImpl>();

//DB
builder.Services.AddScoped<ConexionBD>();

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
