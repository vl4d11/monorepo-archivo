using Microsoft.AspNetCore.Mvc;
using proyecto_archivos_vladi.AccesoDatos;

namespace proyecto_archivos_vladi.Controllers;

[ApiController]
[Route("llamada/fetch")]
public class FetchController : Controller
{
    private readonly ILogger<FetchController> _logger;
    private readonly IConfiguration _configuration;
    private readonly IHttpClientFactory _httpClientFactory;

    public FetchController(ILogger<FetchController> logger, IConfiguration configuration, IHttpClientFactory httpClientFactory)
    {
        _logger = logger;
        _configuration = configuration;
        _httpClientFactory = httpClientFactory;
    }

    [HttpPost("acceso")]
    public string TraerDatosIniciales()
    {
        try
        {
            string rpta = "";
            string user = Request.Form["data1"].ToString();
            string clave = Request.Form["data2"].ToString();
            string usuario = $"{user}|{clave}";

            daSQL odaSQL = new daSQL(_configuration, "CNX");
            rpta = odaSQL.ejecutarComando("dbo.usp_loginVerAcopioMinero", "@data", usuario);
            if (rpta == "")
            {
                _logger.LogError("dbo.usp_loginVerAcopioMinero '{data}'", usuario);
                rpta = "error";
            }
            return rpta;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al guardar la data...");
            return "error";
        }
    }

    [HttpPost("lotes")]
    public string TraerDatoLote()
    {
        try
        {
            string rpta = "";
            string data = Request.Form["data"].ToString();

            daSQL odaSQL = new daSQL(_configuration, "CNX");
            rpta = odaSQL.ejecutarComando("dbo.usp_listarLoteAcopioMinero", "@data", data);
            if (rpta == "")
            {
                _logger.LogError("dbo.usp_listarLoteAcopioMinero '{data}'", data);
                rpta = "error";
            }
            return rpta;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al guardar la data...");
            return "error";
        }
    }

    [HttpPost("descargar")]
    public async Task<IActionResult> DescargarArchivo()
    {
        try
        {
            var archivo = Request.Form["archivo"].ToString();
            if (string.IsNullOrEmpty(archivo))
                return BadRequest("Archivo inválido");

            var tokenUrl = Environment.GetEnvironmentVariable("TOKENURL");
            var downloadUrl = Environment.GetEnvironmentVariable("DOWNLOADURL");
            var http = _httpClientFactory.CreateClient();

            var tokenResp = await http.PostAsync(
                tokenUrl,
                new StringContent("{}", System.Text.Encoding.UTF8, "application/json")
            );

            if (!tokenResp.IsSuccessStatusCode)
                return StatusCode(500, "Error obteniendo token");

            var tokenJson = await tokenResp.Content.ReadAsStringAsync();
            var token = System.Text.Json.JsonDocument.Parse(tokenJson)
                .RootElement.GetProperty("token").GetString();

            // Descargar archivo
            var form = new MultipartFormDataContent();
            form.Add(new StringContent(archivo), "archivo");

            var req = new HttpRequestMessage(HttpMethod.Post, downloadUrl);
            req.Headers.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);
            req.Content = form;

            var fileResp = await http.SendAsync(req);
            if (!fileResp.IsSuccessStatusCode)
                return NotFound();

            var bytes = await fileResp.Content.ReadAsByteArrayAsync();
            var fileName = Path.GetFileName(archivo);
            return File(bytes, "application/pdf", fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error en descarga");
            return StatusCode(500);
        }
    }

    [HttpPost("carga")]
    public async Task<IActionResult> UploadArchivo()
    {
        try
        {
            var nombre = Request.Form["nombre"].ToString();
            var dato = Request.Form["dato"].ToString();
            var archivo = Request.Form.Files.FirstOrDefault();

            if (string.IsNullOrEmpty(nombre) || archivo == null)
                return BadRequest("Datos inválidos");

            var tokenUrl = Environment.GetEnvironmentVariable("TOKENUPLOADURL");
            var uploadUrl = Environment.GetEnvironmentVariable("UPLOADURL");
            var http = _httpClientFactory.CreateClient();

            var tokenResp = await http.PostAsync(
                tokenUrl,
                new StringContent("{}", System.Text.Encoding.UTF8, "application/json")
            );

            if (!tokenResp.IsSuccessStatusCode)
                return StatusCode(500, "Error obteniendo token");

            var tokenJson = await tokenResp.Content.ReadAsStringAsync();
            var token = System.Text.Json.JsonDocument.Parse(tokenJson)
                .RootElement.GetProperty("token").GetString();

            var form = new MultipartFormDataContent();
            form.Add(new StringContent(nombre), "nombre");

            var fileContent = new StreamContent(archivo.OpenReadStream());
            fileContent.Headers.ContentType =
                new System.Net.Http.Headers.MediaTypeHeaderValue(archivo.ContentType);

            form.Add(fileContent, "archivo", archivo.FileName);

            var req = new HttpRequestMessage(HttpMethod.Post, uploadUrl);
            req.Headers.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);
            req.Content = form;

            var resp = await http.SendAsync(req);

            if (!resp.IsSuccessStatusCode)
                return StatusCode((int)resp.StatusCode, "Error subiendo archivo");

            string rpta = "";
            daSQL odaSQL = new daSQL(_configuration, "CNX");
            rpta = odaSQL.ejecutarComando("dbo.usp_actualizaUsuarioSubeAcopioMinero03", "@data", dato);
            return Ok(rpta);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error en upload");
            return StatusCode(500);
        }
    }

    [HttpGet("listaCombustible")]
    public string TraerListaDotacionCombustible()
    {
        try
        {
            string rpta = "";
            daSQL odaSQL = new daSQL(_configuration, "CNX2");
            rpta = odaSQL.ejecutarComando("dbo.usp_listaDotacionCombustible");
            return rpta;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al guardar la data...");
            return "error";
        }
    }

}
