using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DentalApp.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class DoctorPhone : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TCKN",
                table: "Doctors");

            // Doktor kayıtlarının geçmişindeki eski ve yeni değerlerden de silinir, hastalarınkine dokunulmaz
            migrationBuilder.Sql("""
                UPDATE AuditLogs
                SET OldValues = JSON_MODIFY(OldValues, '$.TCKN', NULL), NewValues = JSON_MODIFY(NewValues, '$.TCKN', NULL)
                WHERE TableName = N'Doctor'
                """);

            migrationBuilder.AddColumn<string>(
                name: "PhoneNumber",
                table: "Doctors",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PhoneNumber",
                table: "Doctors");

            migrationBuilder.AddColumn<string>(
                name: "TCKN",
                table: "Doctors",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }
    }
}
