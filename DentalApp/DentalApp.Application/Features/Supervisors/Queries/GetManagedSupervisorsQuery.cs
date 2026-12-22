using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Supervisors.Queries
{
    /// <summary>Yonetici Paneli icin pasifler dahil butun danismanlar. Hasta formundaki secenekler GetAllSupervisorsQuery'den gelir.</summary>
    public record GetManagedSupervisorsQuery : IRequest<GetManagedSupervisorsResponse>;

    public record ManagedSupervisorDto(Guid Id, string FullName, bool IsActive, int PatientCount);
    public record GetManagedSupervisorsResponse(List<ManagedSupervisorDto> Supervisors);

    public class GetManagedSupervisorsQueryHandler : IRequestHandler<GetManagedSupervisorsQuery, GetManagedSupervisorsResponse>
    {
        private readonly IApplicationDbContext _context;

        public GetManagedSupervisorsQueryHandler(IApplicationDbContext context) => _context = context;

        public async Task<GetManagedSupervisorsResponse> Handle(GetManagedSupervisorsQuery request, CancellationToken cancellationToken)
        {
            // Hasta sayisi butun doktorlarin hastalarini kapsar, cunku danismanlar ortaktir
            var supervisors = await _context.Supervisors
                .AsNoTracking()
                .OrderBy(s => s.FullName)
                .Select(s => new ManagedSupervisorDto(s.Id, s.FullName, !s.IsDeleted, s.Patients.Count()))
                .ToListAsync(cancellationToken);
            return new GetManagedSupervisorsResponse(supervisors);
        }
    }
}
