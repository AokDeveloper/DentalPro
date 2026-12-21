using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Planner
{
    /// <summary>Kaydin tum alanlarini gunceller (takvimde surukle-birak ve tamamlandi isareti dahil).</summary>
    public record UpdatePlannerEventCommand : IRequest, IPlannerEventFields
    {
        public Guid Id { get; init; }
        public string Title { get; init; } = string.Empty;
        public string? Description { get; init; }
        public PlannerEventType Type { get; init; }
        public DateTime Start { get; init; }
        public DateTime End { get; init; }
        public bool AllDay { get; init; }
        public bool IsCompleted { get; init; }
    }

    public class UpdatePlannerEventCommandValidator : AbstractValidator<UpdatePlannerEventCommand>
    {
        public UpdatePlannerEventCommandValidator() => this.AddFieldRules();
    }

    public class UpdatePlannerEventCommandHandler : IRequestHandler<UpdatePlannerEventCommand>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public UpdatePlannerEventCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task Handle(UpdatePlannerEventCommand request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: baskasinin kaydi "bulunamadi" olarak doner
            var doctorId = _currentUserService.GetRequiredDoctorId();
            var entity = await _context.PlannerEvents
                .FirstOrDefaultAsync(e => e.Id == request.Id && e.DoctorId == doctorId, cancellationToken)
                ?? throw new NotFoundException("Planlayıcı kaydı", request.Id);

            entity.Update(request.Title, request.Description, request.Type,
                request.Start, request.End, request.AllDay, request.IsCompleted);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
