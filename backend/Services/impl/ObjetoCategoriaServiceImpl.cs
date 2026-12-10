using System;
using backend.DTOs;
using backend.Models;
using backend.Repositories;

namespace backend.Services.impl;

public class ObjetoCategoriaServiceImpl : IObjetoCategoriaService
{
    private readonly IObjetoCategoriaRepository _objetoCategoriaRepository;

    public ObjetoCategoriaServiceImpl(IObjetoCategoriaRepository objetoCategoriaRepository)
    {
        _objetoCategoriaRepository = objetoCategoriaRepository;
    }

    public async Task<ApiResponse<ObjetoCategoria>> Create(ObjetoCategoria item)
    {
        var registedCategory = await _objetoCategoriaRepository.Create(item);
        return ApiResponse<ObjetoCategoria>.Ok(registedCategory, "Categoria registrada correctamente");
    }

    public async Task<ApiResponse<bool>> DeleteById(int id)
    {
        var isDeletedCategory = await _objetoCategoriaRepository.DeleteById(id);
        if (!isDeletedCategory)
            return ApiResponse<bool>.Fail("Error al eliminar categoria");
        return ApiResponse<bool>.Ok(isDeletedCategory, "Categoria eliminada correctamente");
    }

    public async Task<ApiResponse<List<ObjetoCategoria>>> FindAll()
    {
        var categories = await _objetoCategoriaRepository.FindAll();
        return ApiResponse<List<ObjetoCategoria>>.Ok(categories);
    }

    public async Task<ApiResponse<ObjetoCategoria>> FindById(int id)
    {
        var category = await _objetoCategoriaRepository.FindById(id);
        if (category == null)
            return ApiResponse<ObjetoCategoria>.Fail($"Categoria con id {id} no encontrada");
        return ApiResponse<ObjetoCategoria>.Ok(category);
    }

    public async Task<ApiResponse<bool>> Update(int id, ObjetoCategoria item)
    {
        var category = await _objetoCategoriaRepository.FindById(id);
        if (category == null)
            return ApiResponse<bool>.Fail($"Categoria con id {id} no encontrada");

        category.Nombre = item.Nombre ?? category.Nombre;
        category.Descripcion = item.Descripcion ?? category.Descripcion;

        var isUpdatedCategory = await _objetoCategoriaRepository.Update(category);
        if (!isUpdatedCategory)
            return ApiResponse<bool>.Fail($"Error al actualizar categoria con id {id}");

        return ApiResponse<bool>.Ok(isUpdatedCategory, "Categoria actualizada correctamente");
    }
}
