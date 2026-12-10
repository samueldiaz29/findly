using System;
using backend.Models;

namespace backend.Repositories;

public interface IObjetoCategoriaRepository
{
    Task<List<ObjetoCategoria>> FindAll();
    Task<ObjetoCategoria?> FindById(int id);
    Task<ObjetoCategoria> Create(ObjetoCategoria item);
    Task<bool> Update(ObjetoCategoria item);
    Task<bool> DeleteById(int id);
}
