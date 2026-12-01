using AutoMapper;
using MotorLink.Application.Subscriptions;
using MotorLink.Application.Users;
using MotorLink.Domain.Common;
using MotorLink.Domain.Entities;

namespace MotorLink.Application.Mapping;

/// <summary>Perfil de AutoMapper: convierte entidades del dominio en DTOs de respuesta.</summary>
public sealed class MappingProfile : Profile
{
    public MappingProfile()
    {
        CreateMap<Plan, PlanDto>();

        CreateMap<Subscription, SubscriptionDto>()
            .ForCtorParam(nameof(SubscriptionDto.PlanCode), o => o.MapFrom(s => s.Plan.Code))
            .ForCtorParam(nameof(SubscriptionDto.PlanName), o => o.MapFrom(s => s.Plan.Name))
            .ForCtorParam(nameof(SubscriptionDto.MonthlyPrice), o => o.MapFrom(s => s.Plan.MonthlyPrice));

        CreateMap<BusinessProfile, BusinessProfileDto>();

        CreateMap<ApplicationUser, ProfileDto>()
            .ForCtorParam(nameof(ProfileDto.UserId), o => o.MapFrom(u => u.Id))
            .ForCtorParam(nameof(ProfileDto.Email), o => o.MapFrom(u => u.Email ?? string.Empty))
            .ForCtorParam(nameof(ProfileDto.ProfileType), o => o.MapFrom(u => u.Profile != null ? u.Profile.ProfileType : ProfileType.Personal))
            .ForCtorParam(nameof(ProfileDto.FirstName), o => o.MapFrom(u => u.Profile != null ? u.Profile.FirstName : string.Empty))
            .ForCtorParam(nameof(ProfileDto.LastName), o => o.MapFrom(u => u.Profile != null ? u.Profile.LastName : string.Empty))
            .ForCtorParam(nameof(ProfileDto.PhoneNumber), o => o.MapFrom(u => u.Profile != null ? u.Profile.PhoneNumber : null))
            .ForCtorParam(nameof(ProfileDto.DocumentNumber), o => o.MapFrom(u => u.Profile != null ? u.Profile.DocumentNumber : null))
            .ForCtorParam(nameof(ProfileDto.DistrictId), o => o.MapFrom(u => u.Profile != null ? u.Profile.DistrictId : null))
            .ForCtorParam(nameof(ProfileDto.Address), o => o.MapFrom(u => u.Profile != null ? u.Profile.Address : null))
            .ForCtorParam(nameof(ProfileDto.Business), o => o.MapFrom(u => u.BusinessProfile != null && !u.BusinessProfile.IsDeleted ? u.BusinessProfile : null));
    }
}
