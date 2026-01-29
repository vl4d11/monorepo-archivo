using Microsoft.AspNetCore.Mvc;

namespace proyecto_archivos_vladi.Controllers;

[Route("seguimiento")]
public class SeguimientoController : Controller
{
    private readonly IWebHostEnvironment _env;

    public SeguimientoController(IWebHostEnvironment env)
    {
        _env = env;
    }

    [HttpGet("lotes")]
    public ActionResult Lotes()
    {
        ViewBag.IsDevelopment = _env.IsDevelopment();
        return View();
    }

}
