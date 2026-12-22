using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Supervisors.Commands
{
    /// <summary>Danismani pasife ya da yeniden aktife alir. Atandigi hastalara dokunmaz.</summary>
    public record SetSupervisorActiveCommand(Guid Id, bool IsActive) : IRequest;

    public class SetSupervisorActiveCommandHandler : IRequestHandler<SetSupervisorActiveCommand>
    {
        private readonly IApplicationDbContext _context;

        public SetSupervisorActiveCommandHandler(IApplicationDbContext context) => _context = context;

        public async Task Handle(SetSupervisorActiveCommand request, CancellationToken cancellationToken)
        {
            var supervisor = await _context.Supervisors.FirstOrDefaultAsync(s => s.Id == request.Id, cancellationToken)
                ?? throw new NotFoundException("Danışman hoca", request.Id);

            supervisor.SetActive(request.IsActive);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
