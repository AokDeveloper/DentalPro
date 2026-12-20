using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Dashboard.Queries
{
    public record GetDashboardStatsQuery : IRequest<DashboardStatsResponse>;

    public record DashboardStatsResponse(
        int PatientCount,             // Sisteme kayitli (silinmemis) hastalarim
        int TotalAppointmentCount,    // Iptal edilenler haric tum randevularim
        int CompletedProcedureCount,  // Tamamlanan randevular = yapilan islem
        int TodayAppointmentCount     // Bugunku randevular (iptal haric)
    );

    public class GetDashboardStatsQueryHandler : IRequestHandler<GetDashboardStatsQuery, DashboardStatsResponse>
    {
        private static readonly TimeZoneInfo Istanbul = FindIstanbulTimeZone();

        private readonly IApplicationDbContext _context;
        private readonly ICurrentUserService _currentUserService;

        public GetDashboardStatsQueryHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<DashboardStatsResponse> Handle(GetDashboardStatsQuery request, CancellationToken cancellationToken)
        {
            // Veri izolasyonu: her asistan sadece kendi hasta ve randevularinin sayisini gorur
            var doctorId = _currentUserService.GetRequiredDoctorId();

            // Randevu saatleri Turkiye yerel saatiyle kaydediliyor; "bugun" de Turkiye saatine gore hesaplanir
            var todayStart = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Istanbul).Date;
            var tomorrowStart = todayStart.AddDays(1);

            var patientCount = await _context.Patients
                .CountAsync(p => p.DoctorId == doctorId, cancellationToken);

            var appointments = _context.Appointments
                .Where(a => a.DoctorId == doctorId && a.Status != AppointmentStatus.Iptal);

            var totalAppointmentCount = await appointments.CountAsync(cancellationToken);
            var completedCount = await appointments
                .CountAsync(a => a.Status == AppointmentStatus.Tamamlandı, cancellationToken);
            var todayCount = await appointments
                .CountAsync(a => a.Date >= todayStart && a.Date < tomorrowStart, cancellationToken);

            return new DashboardStatsResponse(patientCount, totalAppointmentCount, completedCount, todayCount);
        }

        private static TimeZoneInfo FindIstanbulTimeZone()
        {
            // Linux/Docker ve Windows (.NET 6+ ICU) IANA adini tanir; bulunamazsa sabit UTC+3 kullanilir
            try { return TimeZoneInfo.FindSystemTimeZoneById("Europe/Istanbul"); }
            catch (TimeZoneNotFoundException) { return TimeZoneInfo.CreateCustomTimeZone("TR", TimeSpan.FromHours(3), "Türkiye", "Türkiye"); }
        }
    }
}
