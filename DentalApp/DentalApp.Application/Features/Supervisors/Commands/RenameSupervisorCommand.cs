using DentalApp.Application.Common;
using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Supervisors.Commands
{
    /// <summary>Hastalar danismanin adini degil kimligini tutar; yeni ad butun hastalarinda kendiliginden gorunur.</summary>
    public record RenameSupervisorCommand : IRequest
    {
        public Guid Id { get; init; }
        public string FullName { get; init; } = string.Empty;
    }

    public class RenameSupervisorCommandHandler : IRequestHandler<RenameSupervisorCommand>
    {
        private readonly IApplicationDbContext _context;

        public RenameSupervisorCommandHandler(IApplicationDbContext context) => _context = context;

        public async Task Handle(RenameSupervisorCommand request, CancellationToken cancellationToken)
        {
            var supervisor = await _context.Supervisors.FirstOrDefaultAsync(s => s.Id == request.Id, cancellationToken)
                ?? throw new NotFoundException("Danışman hoca", request.Id);

            supervisor.Rename(request.FullName);
            await UniqueName.EnsureFreeAsync(supervisor.FullName,
                _context.Supervisors.Where(s => s.Id != supervisor.Id).Select(s => new UniqueName.Entry(s.FullName, s.IsDeleted)), cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
