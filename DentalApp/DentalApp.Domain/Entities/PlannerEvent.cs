using DentalApp.Domain.Common;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Enums;

namespace DentalApp.Domain.Entities
{
    /// <summary>
    /// Planlayicidaki kisisel kayit: not, toplanti, gorev veya hatirlatma.
    /// Saatler randevular gibi Turkiye yerel saatiyle tutulur.
    /// Tum gun kayitlarinda End, son gunun ertesi 00:00'idir (bitis haric).
    /// </summary>
    public class PlannerEvent : BaseEntity
    {
        public Guid DoctorId { get; private set; }
        public string Title { get; private set; } = null!;
        public string? Description { get; private set; }
        public PlannerEventType Type { get; private set; }
        public DateTime Start { get; private set; }
        public DateTime End { get; private set; }
        public bool AllDay { get; private set; }
        public bool IsCompleted { get; private set; }

        protected PlannerEvent() { }

        public PlannerEvent(Guid doctorId, string title, string? description, PlannerEventType type,
            DateTime start, DateTime end, bool allDay)
        {
            DoctorId = doctorId;
            Update(title, description, type, start, end, allDay, false);
        }

        public void Update(string title, string? description, PlannerEventType type,
            DateTime start, DateTime end, bool allDay, bool isCompleted)
        {
            if (string.IsNullOrWhiteSpace(title))
                throw new InvalidActionException("Başlık boş olamaz.");
            if (end <= start)
                throw new InvalidActionException("Bitiş zamanı başlangıçtan sonra olmalıdır.");

            Title = title.Trim();
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
            Type = type;
            Start = start;
            End = end;
            AllDay = allDay;
            IsCompleted = isCompleted;
        }
    }
}
