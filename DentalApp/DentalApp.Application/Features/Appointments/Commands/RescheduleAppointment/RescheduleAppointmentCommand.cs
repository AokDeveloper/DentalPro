using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Application.Common.Time;
using DentalApp.Domain.DomainExceptionHandler;
using DentalApp.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Appointments.Commands.RescheduleAppointment
{
    /// <summary>
    /// Randevunun yalnizca tarih/saatini degistirir. Hasta, sure ve notlar ayni kalir.
    /// Date: Turkiye yerel saati (saat dilimi bilgisi olmadan), ornek "2026-12-22T10:30:00".
    /// </summary>
    public record RescheduleAppointmentCommand : IRequest
    {
        public Guid Id { get; init; }
        public DateTime Date { get; init; }
    }

    public class RescheduleAppointmentCommandValidator : AbstractValidator<RescheduleAppointmentCommand>
    {
        public RescheduleAppointmentCommandValidator()
        {
            RuleFor(x => x.Date)
                .NotEmpty().WithMessage("Yeni randevu saati zorunludur.")
                .Must(date => date > TurkeyTime.Now).WithMessage("Randevu geçmiş bir saate taşınamaz.");
        }
    }

    public class RescheduleAppointmentCommandHandler : IRequestHandler<RescheduleAppointmentCommand>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public RescheduleAppointmentCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task Handle(RescheduleAppointmentCommand request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: sadece kendi randevusunu tasiyabilir
            var doctorId = _currentUserService.GetRequiredDoctorId();
            var appointment = await _context.Appointments
                .FirstOrDefaultAsync(a => a.Id == request.Id && a.DoctorId == doctorId, cancellationToken)
                ?? throw new NotFoundException("Randevu", request.Id);

            var newStart = request.Date;
            var newEnd = newStart.AddMinutes(appointment.Duration);

            // Yeni saat araligi, iptal edilmemis baska bir randevuyla cakismamali
            // (silinen hastalarin randevulari listede gorunmedigi icin cakisma sayilmaz)
            var overlaps = await _context.Appointments
                .AnyAsync(a => a.DoctorId == doctorId
                            && a.Id != appointment.Id
                            && a.Status != AppointmentStatus.Iptal
                            && !a.Patient.IsDeleted
                            && a.Date < newEnd
                            && a.Date.AddMinutes(a.Duration) > newStart,
                          cancellationToken);
            if (overlaps)
                throw new InvalidActionException("Seçilen saat başka bir randevuyla çakışıyor. Lütfen boş bir saat seçin.");

            appointment.Reschedule(newStart);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
