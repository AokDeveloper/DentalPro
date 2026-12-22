using DentalApp.Application.Common;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Entities;
using MediatR;

namespace DentalApp.Application.Features.Supervisors.Commands
{
    public record CreateSupervisorCommand : IRequest<Guid>
    {
        public string FullName { get; init; } = string.Empty;
    }

    public class CreateSupervisorCommandHandler : IRequestHandler<CreateSupervisorCommand, Guid>
    {
        private readonly IApplicationDbContext _context;

        public CreateSupervisorCommandHandler(IApplicationDbContext context) => _context = context;

        public async Task<Guid> Handle(CreateSupervisorCommand request, CancellationToken cancellationToken)
        {
            var supervisor = new Supervisor(request.FullName);
            await UniqueName.EnsureFreeAsync(supervisor.FullName,
                _context.Supervisors.Select(s => new UniqueName.Entry(s.FullName, s.IsDeleted)), cancellationToken);

            _context.Supervisors.Add(supervisor);
            await _context.SaveChangesAsync(cancellationToken);
            return supervisor.Id;
        }
    }
}
