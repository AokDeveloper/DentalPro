using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Planner
{
    public record DeletePlannerEventCommand : IRequest
    {
        public Guid Id { get; init; }
    }

    public class DeletePlannerEventCommandHandler : IRequestHandler<DeletePlannerEventCommand>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public DeletePlannerEventCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task Handle(DeletePlannerEventCommand request, CancellationToken cancellationToken)
        {
            var doctorId = _currentUserService.GetRequiredDoctorId();
            var entity = await _context.PlannerEvents
                .FirstOrDefaultAsync(e => e.Id == request.Id && e.DoctorId == doctorId, cancellationToken)
                ?? throw new NotFoundException("Planlayıcı kaydı", request.Id);

            // Kisisel not/toplanti kaydi: kalici silinir (AuditLog'a eski degerleriyle yazilir)
            _context.PlannerEvents.Remove(entity);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
