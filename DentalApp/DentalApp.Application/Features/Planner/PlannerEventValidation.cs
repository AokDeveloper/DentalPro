using DentalApp.Domain.Enums;
using FluentValidation;

namespace DentalApp.Application.Features.Planner
{
    /// <summary>Ekleme ve guncellemede ortak alanlar.</summary>
    public interface IPlannerEventFields
    {
        string Title { get; }
        string? Description { get; }
        PlannerEventType Type { get; }
        DateTime Start { get; }
        DateTime End { get; }
        bool AllDay { get; }
    }

    public static class PlannerEventValidation
    {
        public static void AddFieldRules<T>(this AbstractValidator<T> v) where T : IPlannerEventFields
        {
            v.RuleFor(x => x.Title)
                .NotEmpty().WithMessage("Başlık zorunludur.")
                .MaximumLength(200).WithMessage("Başlık en fazla 200 karakter olabilir.");
            v.RuleFor(x => x.Description)
                .MaximumLength(2000).WithMessage("Açıklama en fazla 2000 karakter olabilir.");
            v.RuleFor(x => x.Type)
                .IsInEnum().WithMessage("Geçersiz kayıt türü.");
            v.RuleFor(x => x.End)
                .GreaterThan(x => x.Start).WithMessage("Bitiş zamanı başlangıçtan sonra olmalıdır.");
            v.RuleFor(x => x)
                .Must(x => (x.End - x.Start).TotalDays <= 366).WithMessage("Bir kayıt en fazla 1 yıl sürebilir.");
        }
    }
}
