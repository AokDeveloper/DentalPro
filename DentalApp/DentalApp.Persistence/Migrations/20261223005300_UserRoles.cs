using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DentalApp.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class UserRoles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Rol tabloya elle eklenmişse yenisi açılmaz, adı koddakiyle (AppRoles) aynı yazılır
            migrationBuilder.Sql("""
                MERGE AspNetRoles AS role
                USING (VALUES (N'admin', N'ADMIN'), (N'doctor', N'DOCTOR')) AS app (Name, NormalizedName)
                ON role.NormalizedName = app.NormalizedName
                WHEN MATCHED THEN UPDATE SET Name = app.Name
                WHEN NOT MATCHED THEN INSERT (Id, Name, NormalizedName, ConcurrencyStamp) VALUES (NEWID(), app.Name, app.NormalizedName, NEWID());
                """);

            // Mevcut kullanıcılar doktor olur. Tek kullanıcı varsa o admin olur, birden çoksa admin deploy/make-admin.sh ile seçilir.
            migrationBuilder.Sql("""
                INSERT INTO AspNetUserRoles (UserId, RoleId)
                SELECT u.Id, r.Id
                FROM AspNetUsers u
                JOIN AspNetRoles r ON r.NormalizedName = IIF((SELECT COUNT(*) FROM AspNetUsers WHERE IsApproved = 1) = 1, N'ADMIN', N'DOCTOR')
                WHERE u.IsApproved = 1 AND NOT EXISTS (SELECT 1 FROM AspNetUserRoles ur WHERE ur.UserId = u.Id)
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Kullanıcıların rol atamaları da birlikte silinir
            migrationBuilder.Sql("DELETE FROM AspNetRoles WHERE NormalizedName IN (N'ADMIN', N'DOCTOR')");
        }
    }
}
