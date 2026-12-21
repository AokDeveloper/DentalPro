using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Planner
{
    /// <summary>Is takibi icin: tamamlanmamis gorevler (tarihi gecmis olanlar dahil), en eskiden yeniye.</summary>
    public record GetOpenTasksQuery : IRequest<GetPlannerEventsResponse>;

    public class GetOpenTasksQueryHandler : IRequestHandler<GetOpenTasksQuery, GetPlannerEventsResponse>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public GetOpenTasksQueryHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<GetPlannerEventsResponse> Handle(GetOpenTasksQuery request, CancellationToken cancellationToken)
        {
            var doctorId = _currentUserService.GetRequiredDoctorId();

            var tasks = await _context.PlannerEvents
                .AsNoTracking()
                .Where(e => e.DoctorId == doctorId && e.Type == PlannerEventType.Gorev && !e.IsCompleted)
                .OrderBy(e => e.Start)
                .Take(100)
                .Select(e => new PlannerEventDto(e.Id, e.Title, e.Description, e.Type, e.Start, e.End, e.AllDay, e.IsCompleted))
                .ToListAsync(cancellationToken);

            return new GetPlannerEventsResponse(tasks);
        }
    }
}
