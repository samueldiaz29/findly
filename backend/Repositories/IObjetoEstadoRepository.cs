using System;
using backend.Models;

namespace backend.Repositories;

public interface IObjetoEstadoRepository
{
    Task<List<ObjetoEstado>> FindAll();
    Task<ObjetoEstado?> FindById(int id);
    Task<ObjetoEstado> Create(ObjetoEstado item);
    Task<bool> Update(ObjetoEstado item);
    Task<bool> DeleteById(int id);
}
