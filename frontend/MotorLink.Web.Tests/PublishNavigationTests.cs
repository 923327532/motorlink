using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MotorLink.Web.Services.Api;

namespace MotorLink.Web.Tests;

public sealed class PublishNavigationTests : IClassFixture<PublishNavigationTests.Factory>
{
    private readonly HttpClient _client;
    public PublishNavigationTests(Factory factory) => _client = factory.CreateClient();

    [Fact]
    public async Task Publish_renders_the_complete_wizard_for_an_authenticated_user()
    {
        var response = await _client.GetAsync("/panel/publish");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        for (var step = 1; step <= 5; step++) Assert.Contains($"data-step=\"{step}\"", body);
        Assert.Contains("data-editable=\"true\"", body);
        Assert.Contains("data-max-photos=\"5\"", body);
        Assert.Contains("id=\"wizard-form\"", body);
        Assert.Contains("data-op-toggle=\"WORK_RENT\"", body);
        Assert.Contains("__RequestVerificationToken", body);
        Assert.Matches("id=\"mileage\"[^>]*value=\"0\"", body);
        Assert.Matches("id=\"previousOwners\"[^>]*value=\"0\"", body);
    }

    [Fact]
    public async Task Continue_with_a_missing_vehicle_returns_a_friendly_404()
    {
        var response = await _client.GetAsync($"/panel/publish/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.DoesNotContain("Exception", await response.Content.ReadAsStringAsync());
    }

    public sealed class Factory : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.ConfigureTestServices(services =>
            {
                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = "NavigationTest";
                    options.DefaultChallengeScheme = "NavigationTest";
                }).AddScheme<AuthenticationSchemeOptions, TestAuthentication>("NavigationTest", _ => { });
                services.ConfigureHttpClientDefaults(http => http.ConfigurePrimaryHttpMessageHandler(() => new ApiStub()));
            });
        }
    }

    private sealed class TestAuthentication(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(
            AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(new ClaimsIdentity(
                [new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Name, "Usuario de prueba")], Scheme.Name)), Scheme.Name)));
    }

    private sealed class ApiStub : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var path = request.RequestUri!.AbsolutePath;
            var response = new HttpResponseMessage(HttpStatusCode.OK);
            object value = path switch
            {
                "/api/v1/subscriptions/current" => new
                {
                    subscription = new { id = Guid.Empty, userId = Guid.Empty, planCode = "FREE", planName = "Gratis", status = "ACTIVE", paymentMode = "NONE" },
                    plan = new { id = 1, code = "FREE", name = "Gratis", maxPhotosPerVehicle = 5, maxActiveListings = 1 },
                    usage = new { activeListings = 0, maxActiveListings = 1, maxPhotosPerVehicle = 5 }
                },
                "/api/v1/notifications/unread-count" => new { count = 0 },
                "/api/v1/listings/mine" => new { items = Array.Empty<object>(), page = 1, pageSize = 50, totalCount = 0, totalPages = 0 },
                _ => Array.Empty<object>()
            };
            if (path.StartsWith("/api/v1/vehicles/"))
            {
                response.StatusCode = HttpStatusCode.NotFound;
                value = new { title = "No encontrado" };
            }
            response.Content = JsonContent.Create(value);
            return Task.FromResult(response);
        }
    }
}
