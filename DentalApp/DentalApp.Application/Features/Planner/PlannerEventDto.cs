using DentalApp.Domain.Enums;

namespace DentalApp.Application.Features.Planner
{
    public record PlannerEventDto(
        Guid Id,
        string Title,
        string? Description,
        PlannerEventType Type,
        DateTime Start,
        DateTime End,
        bool AllDay,
        bool IsCompleted
    );
}
