using AutoMapper;
using Microsoft.Extensions.Logging.Abstractions;
using MotorLink.Application.Mapping;
using MotorLink.Application.Subscriptions;
using MotorLink.Application.Users;
using MotorLink.Domain.Common;
using MotorLink.Domain.Entities;

namespace MotorLink.UnitTests;

public sealed class MappingTests
{
    private static IMapper CrearMapper() =>
        new MapperConfiguration(cfg => cfg.AddProfile<MappingProfile>(), NullLoggerFactory.Instance).CreateMapper();

    [Fact]
    public void La_configuracion_de_AutoMapper_es_valida() =>
        new MapperConfiguration(cfg => cfg.AddProfile<MappingProfile>(), NullLoggerFactory.Instance).AssertConfigurationIsValid();

    [Fact]
    public void Plan_se_mapea_a_PlanDto()
    {
        var plan = new Plan { Id = 3, Code = "PRO", Name = "Pro", MonthlyPrice = 49.9m, MaxActiveListings = 20, IsActive = true };
        var dto = CrearMapper().Map<PlanDto>(plan);
        Assert.Equal("PRO", dto.Code);
        Assert.Equal(49.9m, dto.MonthlyPrice);
        Assert.Equal(20, dto.MaxActiveListings);
    }

    [Fact]
    public void Usuario_sin_perfil_se_mapea_con_valores_por_defecto()
    {
        var user = new ApplicationUser { Id = Guid.NewGuid(), Email = "a@b.com" };
        var dto = CrearMapper().Map<ProfileDto>(user);
        Assert.Equal("a@b.com", dto.Email);
        Assert.Equal(ProfileType.Personal, dto.ProfileType);
        Assert.Equal(string.Empty, dto.FirstName);
        Assert.Null(dto.Business);
    }

    [Fact]
    public void Usuario_con_perfil_se_mapea_y_el_negocio_eliminado_se_omite()
    {
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(), Email = "a@b.com",
            Profile = new UserProfile { FirstName = "Ana", LastName = "Paz", PhoneNumber = "999" },
            BusinessProfile = new BusinessProfile { BusinessName = "Autos SAC", IsDeleted = true }
        };
        var dto = CrearMapper().Map<ProfileDto>(user);
        Assert.Equal("Ana", dto.FirstName);
        Assert.Null(dto.Business);

        user.BusinessProfile.IsDeleted = false;
        Assert.Equal("Autos SAC", CrearMapper().Map<ProfileDto>(user).Business!.BusinessName);
    }
}
