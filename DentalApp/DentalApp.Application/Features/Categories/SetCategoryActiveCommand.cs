using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Categories
{
    /// <summary>Kategoriyi pasife ya da yeniden aktife alir. Hastalara verilmis etiketlere dokunmaz.</summary>
    public record SetCategoryActiveCommand(Guid Id, bool IsActive) : IRequest;

    public class SetCategoryActiveCommandHandler : IRequestHandler<SetCategoryActiveCommand>
    {
        private readonly IApplicationDbContext _context;

        public SetCategoryActiveCommandHandler(IApplicationDbContext context) => _context = context;

        public async Task Handle(SetCategoryActiveCommand request, CancellationToken cancellationToken)
        {
            var category = await _context.PatientCategories.FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken)
                ?? throw new NotFoundException("Kategori", request.Id);

            category.SetActive(request.IsActive);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
