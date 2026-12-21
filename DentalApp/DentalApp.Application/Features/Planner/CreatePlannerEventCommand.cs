using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Entities;
using DentalApp.Domain.Enums;
using FluentValidation;
using MediatR;

namespace DentalApp.Application.Features.Planner
{
    public record CreatePlannerEventCommand : IRequest<Guid>, IPlannerEventFields
    {
        public string Title { get; init; } = string.Empty;
        public string? Description { get; init; }
        public PlannerEventType Type { get; init; } = PlannerEventType.Not;
        public DateTime Start { get; init; }
        public DateTime End { get; init; }
        public bool AllDay { get; init; }
    }

    public class CreatePlannerEventCommandValidator : AbstractValidator<CreatePlannerEventCommand>
    {
        public CreatePlannerEventCommandValidator() => this.AddFieldRules();
    }

    public class CreatePlannerEventCommandHandler : IRequestHandler<CreatePlannerEventCommand, Guid>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public CreatePlannerEventCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<Guid> Handle(CreatePlannerEventCommand request, CancellationToken cancellationToken)
        {
            var doctorId = _currentUserService.GetRequiredDoctorId();
            var entity = new PlannerEvent(doctorId, request.Title, request.Description, request.Type,
                request.Start, request.End, request.AllDay);

            _context.PlannerEvents.Add(entity);
            await _context.SaveChangesAsync(cancellationToken);
            return entity.Id;
        }
    }
}
