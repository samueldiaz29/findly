using backend.DTOs.request;
using backend.Models;
using backend.Services.impl;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers
{
    [Route("api/v1/[controller]")]
    [ApiController]
    public class ObjetoCategoriaController : ControllerBase
    {
        private readonly IObjetoCategoriaService _objetoCategoriaService;

        public ObjetoCategoriaController(IObjetoCategoriaService objetoCategoriaService)
        {
            _objetoCategoriaService = objetoCategoriaService;
        }

        [HttpGet("all")]
        public async Task<IActionResult> FindAll()
        {
            return Ok(await _objetoCategoriaService.FindAll());
        }

        [HttpGet("{id:int}/id")]
        public async Task<IActionResult> FindById(int id)
        {
            var category = await _objetoCategoriaService.FindById(id);
            if (!category.Success)
                return NotFound(category);
            return Ok(category);
        }

        [HttpDelete("{id:int}/delete")]
        public async Task<IActionResult> DeleteById(int id)
        {
            var isDeletedCategory = await _objetoCategoriaService.DeleteById(id);
            if (!isDeletedCategory.Success)
                return NotFound(isDeletedCategory);

            return NoContent();
        }

        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] ObjetoCategoriaRq request)
        {
            var registeredCategory = await _objetoCategoriaService.Create(toEntity(request));
            return StatusCode(StatusCodes.Status201Created, registeredCategory);
        }

        [HttpPut("{id:int}/update")]
        public async Task<IActionResult> Update(int id, [FromBody] ObjetoCategoriaRq request)
        {
            var updatedCategory = await _objetoCategoriaService.Update(id, toEntity(request));
            if (!updatedCategory.Success)
                return NotFound(updatedCategory);

            return Ok(updatedCategory);
        }

        private ObjetoCategoria toEntity(ObjetoCategoriaRq request)
        {
            return new ObjetoCategoria
            {
                Nombre = request.Nombre,
                Descripcion = request.Descripcion
            };
        }
    }
}
