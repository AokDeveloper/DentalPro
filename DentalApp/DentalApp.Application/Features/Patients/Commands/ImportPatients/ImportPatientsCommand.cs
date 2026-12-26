using MediatR;

namespace DentalApp.Application.Features.Patients.Commands.ImportPatients
{
    /// <summary>
    /// Excel dosyasındaki hastaları ekler. Önce Save kapalı gönderilip sonuç kullanıcıya gösterilir, onaylarsa aynı dosya Save açık gönderilir.
    /// Hatalı satırlar atlanır; düzeltilen dosya yeniden yüklenince daha önce eklenenler tekrar eklenmez.
    /// </summary>
    public record ImportPatientsCommand : IRequest<ImportPatientsResponse>
    {
        public required Stream File { get; init; }
        public bool Save { get; init; }

        /// <summary>Dosyadaki hoca adı için kullanıcının seçtiği danışman, danışmansız eklenecekse null. Burada olmayan ad kendiliğinden eşleştirilir.</summary>
        public Dictionary<string, Guid?> SupervisorChoices { get; init; } = new();
    }

    /// <param name="ReadyCount">Eklenebilecek, Save açıksa eklenmiş hasta sayısı</param>
    /// <param name="AlreadyRegisteredCount">Doktorun listesinde zaten olduğu için atlanan satır sayısı</param>
    public record ImportPatientsResponse(int ReadyCount, int AlreadyRegisteredCount, List<ImportRowError> Errors, List<ImportSupervisor> Supervisors);

    public record ImportRowError(int RowNumber, string PatientName, string Message);

    /// <summary>Eklenebilecek hastaların danışman hocası olarak yazılmış bir ad ve eşleştiği danışman</summary>
    public record ImportSupervisor(string Name, int PatientCount, Guid? SupervisorId);
}
