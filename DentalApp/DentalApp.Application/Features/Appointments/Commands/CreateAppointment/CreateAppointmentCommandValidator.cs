using DentalApp.Application.Common.Time;
using FluentValidation;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Application.Features.Appointments.Commands.CreateAppointment
{
    public class CreateAppointmentCommandValidator : AbstractValidator<CreateAppointmentCommand>
    {
        public CreateAppointmentCommandValidator()
        {
            RuleFor(x => x.PatientId)
                .NotEmpty().WithMessage("Hasta seçimi zorunludur.");

            RuleFor(x => x.Date)
                .NotEmpty().WithMessage("Randevu tarihi zorunludur.")
                // Randevu saati Turkiye yerel saatiyle gelir; karsilastirma da Turkiye saatine gore yapilir
                .Must(date => date > TurkeyTime.Now).WithMessage("Geçmiş bir tarihe randevu oluşturulamaz.");

            RuleFor(x => x.Duration)
                .InclusiveBetween(30, 540).WithMessage("Randevu süresi 30 dakika ile 9 saat arasında olmalıdır.");

            // İsteğe bağlı not uzunluğu kontrolü
            RuleFor(x => x.Notes)
                .MaximumLength(500).WithMessage("Not alanı en fazla 500 karakter olabilir.");
        }
    }
}