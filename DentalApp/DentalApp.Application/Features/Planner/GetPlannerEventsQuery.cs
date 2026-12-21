using DentalApp.Application.Common.Interfaces;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Planner
{
    /// <summary>Takvimde gorunen tarih araligindaki kayitlar (From dahil, To haric; Turkiye yerel saati).</summary>
    public record GetPlannerEventsQuery : IRequest<GetPlannerEventsResponse>
    {
        public DateTime From { get; init; }
        public DateTime To { get; init; }
    }

    public record GetPlannerEventsResponse(List<PlannerEventDto> Events);

    public class GetPlannerEventsQueryValidator : AbstractValidator<GetPlannerEventsQuery>
    {
        public GetPlannerEventsQueryValidator()
        {
            RuleFor(x => x.To).GreaterThan(x => x.From).WithMessage("Bitiş tarihi başlangıçtan sonra olmalıdır.");
            RuleFor(x => x).Must(x => (x.To - x.From).TotalDays <= 400).WithMessage("En fazla 400 günlük aralık sorgulanabilir.");
        }
    }

    public class GetPlannerEventsQueryHandler : IRequestHandler<GetPlannerEventsQuery, GetPlannerEventsResponse>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public GetPlannerEventsQueryHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<GetPlannerEventsResponse> Handle(GetPlannerEventsQuery request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: her kullanici sadece kendi planlayici kayitlarini gorur
            var doctorId = _currentUserService.GetRequiredDoctorId();

            var events = await _context.PlannerEvents
                .AsNoTracking()
                .Where(e => e.DoctorId == doctorId && e.Start < request.To && e.End > request.From)
                .OrderBy(e => e.Start)
                .Select(e => new PlannerEventDto(e.Id, e.Title, e.Description, e.Type, e.Start, e.End, e.AllDay, e.IsCompleted))
                .ToListAsync(cancellationToken);

            return new GetPlannerEventsResponse(events);
        }
    }
}
