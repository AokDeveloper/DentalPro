using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.DomainExceptionHandler;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Patients.Commands.UpdatePatient
{
    public record UpdatePatientCommand : IRequest
    {
        public Guid Id { get; init; }   // URL'deki {id}
        public string FirstName { get; init; } = string.Empty;
        public string LastName { get; init; } = string.Empty;
        public string TCKN { get; init; } = string.Empty;
        public string PhoneNumber { get; init; } = string.Empty;
        public DateOnly BirthDate { get; init; }
        public string? PatientNotes { get; init; }
        public Guid? SupervisorId { get; init; }
        public List<Guid> SelectedCategoryIds { get; init; } = new();
    }

    public class UpdatePatientCommandValidator : AbstractValidator<UpdatePatientCommand>
    {
        public UpdatePatientCommandValidator()
        {
            // Hasta olusturma ile ayni kurallar
            RuleFor(v => v.FirstName)
                .NotEmpty().WithMessage("İsim alanı boş geçilemez.")
                .MaximumLength(50);

            RuleFor(v => v.LastName)
                .NotEmpty().WithMessage("Soyad alanı boş geçilemez.")
                .MaximumLength(50);

            RuleFor(v => v.TCKN)
                .NotEmpty().WithMessage("TCKN gereklidir.")
                .Length(11).WithMessage("TCKN 11 haneli olmalıdır.")
                .Matches("^[0-9]*$").WithMessage("TCKN sadece rakamlardan oluşmalıdır.");

            RuleFor(v => v.PhoneNumber)
                .NotEmpty().WithMessage("Telefon numarası gereklidir.");
        }
    }

    public class UpdatePatientCommandHandler : IRequestHandler<UpdatePatientCommand>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public UpdatePatientCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task Handle(UpdatePatientCommand request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: sadece kendi hastasini duzenleyebilir
            var doctorId = _currentUserService.GetRequiredDoctorId();
            var patient = await _context.Patients
                .Include(p => p.PatientCategories)
                .FirstOrDefaultAsync(p => p.Id == request.Id && p.DoctorId == doctorId, cancellationToken)
                ?? throw new NotFoundException("Hasta", request.Id);

            // TCKN tekil: silinmis kayitlar da veritabanindaki tekil indekse takilir, o yuzden filtre kapatilir
            if (patient.TCKN != request.TCKN)
            {
                var tcknTaken = await _context.Patients
                    .IgnoreQueryFilters()
                    .AnyAsync(p => p.TCKN == request.TCKN && p.Id != patient.Id, cancellationToken);
                if (tcknTaken)
                    throw new InvalidActionException("Bu T.C. Kimlik Numarası ile kayıtlı başka bir hasta var.");
            }

            patient.UpdateDetails(
                request.FirstName,
                request.LastName,
                request.TCKN,
                request.PhoneNumber,
                request.BirthDate,
                request.SupervisorId,
                request.PatientNotes);

            // Kategoriler: secilen listeyle birebir esitlenir
            var selectedIds = request.SelectedCategoryIds?.Distinct().ToList() ?? new List<Guid>();
            var categories = await _context.PatientCategories
                .Where(c => selectedIds.Contains(c.Id))
                .ToListAsync(cancellationToken);

            patient.PatientCategories.Clear();
            foreach (var category in categories)
                patient.PatientCategories.Add(category);

            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
