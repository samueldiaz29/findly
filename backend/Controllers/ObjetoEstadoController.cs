using backend.DTOs.request;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers
{
    [Route("api/v1/[controller]")]
    [ApiController]
    public class ObjetoEstadoController : ControllerBase
    {
        private readonly IObjetoEstadoService _objetoEstadoService;

        public ObjetoEstadoController(IObjetoEstadoService objetoEstadoService)
        {
            _objetoEstadoService = objetoEstadoService;
        }

        [HttpGet("all")]
        public async Task<IActionResult> FindAll()
        {
            var response = await _objetoEstadoService.FindAll();
            return Ok(response);
        }

        [HttpGet("{id:int}/find")]
        public async Task<IActionResult> FindById(int id)
        {
            var response = await _objetoEstadoService.FindById(id);
            if (!response.Success)
                return NotFound(response);

            return Ok(response);
        }

        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] ObjetoEstadoRq request)
        {
            var response = await _objetoEstadoService.Create(toEntity(request));
            return StatusCode(StatusCodes.Status201Created, response);
        }

        [HttpPut("{id:int}/update")]
        public async Task<IActionResult> Update(int id, [FromBody] ObjetoEstadoRq request)
        {
            var response = await _objetoEstadoService.Update(id, toEntity(request));
            if (!response.Success)
                return NotFound(response);
            return Ok(response);
        }

        [HttpDelete("{id:int}/delete")]
        public async Task<IActionResult> DeleteById(int id)
        {
            var response = await _objetoEstadoService.DeleteById(id);
            if (!response.Success)
                return NotFound(response);

            return NoContent();
        }

        private ObjetoEstado toEntity(ObjetoEstadoRq request)
        {
            return new ObjetoEstado
            {
                Nombre = request.Nombre,
                Descripcion = request.Descripcion
            };
        }
    }
}
