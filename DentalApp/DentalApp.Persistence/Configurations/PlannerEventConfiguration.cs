using DentalApp.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DentalApp.Persistence.Configurations
{
    public class PlannerEventConfiguration : IEntityTypeConfiguration<PlannerEvent>
    {
        public void Configure(EntityTypeBuilder<PlannerEvent> builder)
        {
            builder.ToTable("PlannerEvents");
            builder.HasKey(x => x.Id);

            builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
            builder.Property(x => x.Description).HasMaxLength(2000);

            builder.HasOne<Doctor>()
                .WithMany()
                .HasForeignKey(x => x.DoctorId)
                .OnDelete(DeleteBehavior.Cascade);

            // Takvim her acilista "bu doktorun su tarih araligindaki kayitlari" diye sorgulanir
            builder.HasIndex(x => new { x.DoctorId, x.Start });
        }
    }
}
