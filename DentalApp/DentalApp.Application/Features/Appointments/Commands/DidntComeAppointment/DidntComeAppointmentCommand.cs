using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Application.Features.Appointments.Commands.DidntComeAppointment
{

    public record DidntComeAppointmentCommand(Guid Id, string CompletionNotes) : IRequest;

    public class DidntComeAppointmentCommandHandler : IRequestHandler<DidntComeAppointmentCommand>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;
        public DidntComeAppointmentCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }
        public async Task Handle(DidntComeAppointmentCommand request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: sadece kendi randevusu uzerinde islem yapabilir
            var currentDoctorId = _currentUserService.GetRequiredDoctorId();
            var appointment = await _context.Appointments
                 .FirstOrDefaultAsync(x => x.Id == request.Id && x.DoctorId == currentDoctorId, cancellationToken);

            if (appointment == null)
            {
                throw new NotFoundException("Randevu", request.Id);
            }

            appointment.DidntCome(request.CompletionNotes);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
