using DentalApp.Application.Common.Interfaces;
using DentalApp.Application.Common.Time;
using DentalApp.Application.Features.Appointments.Queries.GetAllAppointments;
using DentalApp.Domain.Enums;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Appointments.Queries.GetAppointmentMessages
{
    /// <summary>Hastalara gonderilecek WhatsApp mesajlarinin iki takip listesi.</summary>
    public record GetAppointmentMessagesQuery : IRequest<AppointmentMessagesResponse>, ILoggableQuery;

    public record AppointmentMessagesResponse(
        List<AppointmentDto> FirstMessages, // Randevusu olusturulmus, ilk mesaji henuz gonderilmemis
        List<AppointmentDto> Tomorrow       // Randevusuna bir gun kalanlar (hatirlatmasi acilanlar dahil)
    );

    public class GetAppointmentMessagesQueryHandler : IRequestHandler<GetAppointmentMessagesQuery, AppointmentMessagesResponse>
    {
        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public GetAppointmentMessagesQueryHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<AppointmentMessagesResponse> Handle(GetAppointmentMessagesQuery request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: her asistan sadece kendi hastalarina mesaj gonderir
            var doctorId = _currentUserService.GetRequiredDoctorId();
            var now = TurkeyTime.Now;
            var tomorrowStart = now.Date.AddDays(1);
            var tomorrowEnd = tomorrowStart.AddDays(1);

            // Iptal edilen, tamamlanan ve saati gecen randevular ile silinen hastalar listelerden duser
            var upcoming = _context.Appointments
                .AsNoTracking()
                .Where(a => a.DoctorId == doctorId
                         && a.Status == AppointmentStatus.Planlandı
                         && !a.Patient.IsDeleted
                         && a.Date > now);

            // Hatirlatmasi gitmis hastadan artik ilk mesaj istenmez
            var firstMessages = await upcoming
                .Where(a => a.FirstMessageReason != FirstMessageReason.Yok
                         && a.FirstMessageOpenedAt == null
                         && a.ReminderOpenedAt == null)
                .OrderBy(a => a.Date)
                .ProjectToType<AppointmentDto>()
                .ToListAsync(cancellationToken);

            var tomorrow = await upcoming
                .Where(a => a.Date >= tomorrowStart && a.Date < tomorrowEnd)
                .OrderBy(a => a.Date)
                .ProjectToType<AppointmentDto>()
                .ToListAsync(cancellationToken);

            return new AppointmentMessagesResponse(firstMessages, tomorrow);
        }
    }
}
