using DentalApp.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DentalApp.Application.Features.Categories
{
    /// <summary>Yonetim sayfasi icin pasifler dahil butun kategoriler. Hasta formundaki secenekler PatientCategoriesQuery'den gelir.</summary>
    public record GetCategoriesQuery : IRequest<GetCategoriesResponse>;

    public record SubCategoryDto(Guid Id, string Name, bool IsActive, int PatientCount);
    public record CategoryDto(Guid Id, string Name, bool IsActive, List<SubCategoryDto> Items);
    public record GetCategoriesResponse(List<CategoryDto> Categories);

    public class GetCategoriesQueryHandler : IRequestHandler<GetCategoriesQuery, GetCategoriesResponse>
    {
        private readonly IApplicationDbContext _context;

        public GetCategoriesQueryHandler(IApplicationDbContext context) => _context = context;

        public async Task<GetCategoriesResponse> Handle(GetCategoriesQuery request, CancellationToken cancellationToken)
        {
            // Hasta sayisi butun doktorlarin hastalarini kapsar, cunku kategoriler ortaktir
            var rows = await _context.PatientCategories
                .AsNoTracking()
                .OrderBy(c => c.Name)
                .Select(c => new { c.Id, c.Name, c.ParentId, IsActive = !c.IsDeleted, PatientCount = c.Patients.Count() })
                .ToListAsync(cancellationToken);

            var children = rows.ToLookup(c => c.ParentId);
            return new GetCategoriesResponse(children[null]
                .Select(c => new CategoryDto(c.Id, c.Name, c.IsActive, children[c.Id]
                    .Select(s => new SubCategoryDto(s.Id, s.Name, s.IsActive, s.PatientCount))
                    .ToList()))
                .ToList());
        }
    }
}
