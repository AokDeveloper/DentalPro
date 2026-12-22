using DentalApp.Application.Common;
using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Categories
{
    /// <summary>Hastalar etiketin adini degil kimligini tutar; yeni ad butun hastalarda kendiliginden gorunur.</summary>
    public record RenameCategoryCommand : IRequest
    {
        public Guid Id { get; init; }
        public string Name { get; init; } = string.Empty;
    }

    public class RenameCategoryCommandHandler : IRequestHandler<RenameCategoryCommand>
    {
        private readonly IApplicationDbContext _context;

        public RenameCategoryCommandHandler(IApplicationDbContext context) => _context = context;

        public async Task Handle(RenameCategoryCommand request, CancellationToken cancellationToken)
        {
            var category = await _context.PatientCategories.FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken)
                ?? throw new NotFoundException("Kategori", request.Id);

            category.Rename(request.Name);
            await UniqueName.EnsureFreeAsync(category.Name, _context.PatientCategories
                .Where(c => c.ParentId == category.ParentId && c.Id != category.Id)
                .Select(c => new UniqueName.Entry(c.Name, c.IsDeleted)), cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
