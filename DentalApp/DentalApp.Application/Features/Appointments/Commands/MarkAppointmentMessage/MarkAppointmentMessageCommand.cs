using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Application.Common.Time;
using DentalApp.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Appointments.Commands.MarkAppointmentMessage
{
    /// <summary>
    /// Hastaya gidecek mesaj icin WhatsApp'in acildigini isaretler; Opened=false isareti geri alir.
    /// Mesaji uygulama gondermez: metin WhatsApp'ta hazir acilir, Gonder'e kullanici basar.
    /// </summary>
    public record MarkAppointmentMessageCommand : IRequest
    {
        public Guid Id { get; init; }
        public AppointmentMessageType Type { get; init; }
        public bool Opened { get; init; }
    }

    public class MarkAppointmentMessageCommandValidator : AbstractValidator<MarkAppointmentMessageCommand>
    {
        public MarkAppointmentMessageCommandValidator()
        {
            RuleFor(x => x.Type).IsInEnum().WithMessage("Geçersiz mesaj türü.");
        }
    }

    public class MarkAppointmentMessageCommandHandler : IRequestHandler<MarkAppointmentMessageCommand>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public MarkAppointmentMessageCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task Handle(MarkAppointmentMessageCommand request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: sadece kendi randevusunu isaretleyebilir
            var doctorId = _currentUserService.GetRequiredDoctorId();
            var appointment = await _context.Appointments
                .FirstOrDefaultAsync(a => a.Id == request.Id && a.DoctorId == doctorId, cancellationToken)
                ?? throw new NotFoundException("Randevu", request.Id);

            appointment.MarkMessage(request.Type, request.Opened ? TurkeyTime.Now : null);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
