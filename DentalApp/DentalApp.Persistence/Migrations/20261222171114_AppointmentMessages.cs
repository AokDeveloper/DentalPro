using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DentalApp.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AppointmentMessages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "FirstMessageOpenedAt",
                table: "Appointments",
                type: "datetime2",
                nullable: true);

            // Mevcut randevular 0 (Yok) ile kalir: onlar icin ilk mesaj istenmez
            migrationBuilder.AddColumn<int>(
                name: "FirstMessageReason",
                table: "Appointments",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "ReminderOpenedAt",
                table: "Appointments",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FirstMessageOpenedAt",
                table: "Appointments");

            migrationBuilder.DropColumn(
                name: "FirstMessageReason",
                table: "Appointments");

            migrationBuilder.DropColumn(
                name: "ReminderOpenedAt",
                table: "Appointments");
        }
    }
}
