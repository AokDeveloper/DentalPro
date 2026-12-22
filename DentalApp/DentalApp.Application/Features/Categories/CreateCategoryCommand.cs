using DentalApp.Application.Common.Exceptions;
using DentalApp.Application.Common.Interfaces;
using DentalApp.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Categories
{
    /// <summary>ParentId bos ise kategori, dolu ise o kategorinin altina alt kategori ekler.</summary>
    public record CreateCategoryCommand : IRequest<Guid>
    {
        public string Name { get; init; } = string.Empty;
        public Guid? ParentId { get; init; }
    }

    public class CreateCategoryCommandHandler : IRequestHandler<CreateCategoryCommand, Guid>
    {
        private readonly IApplicationDbContext _context;

        public CreateCategoryCommandHandler(IApplicationDbContext context) => _context = context;

        public async Task<Guid> Handle(CreateCategoryCommand request, CancellationToken cancellationToken)
        {
            PatientCategory? parent = null;
            if (request.ParentId is Guid parentId)
                parent = await _context.PatientCategories.FirstOrDefaultAsync(c => c.Id == parentId, cancellationToken)
                    ?? throw new NotFoundException("Kategori", parentId);

            var category = new PatientCategory(request.Name, parent);
            await _context.EnsureNameIsFreeAsync(category, cancellationToken);

            _context.PatientCategories.Add(category);
            await _context.SaveChangesAsync(cancellationToken);
            return category.Id;
        }
    }
}
