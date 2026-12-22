using DentalApp.Application.Features.Categories;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Admin
{
    public class GetCategories : EndpointWithoutRequest<GetCategoriesResponse>
    {
        private readonly IMediator _mediator;
        public GetCategories(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Get("patient-categories");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Hasta kategorilerini pasifler dahil listele");
        }

        public override async Task HandleAsync(CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(new GetCategoriesQuery(), ct), ct);
    }

    public class CreateCategory : Endpoint<CreateCategoryCommand, Guid>
    {
        private readonly IMediator _mediator;
        public CreateCategory(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Post("patient-categories");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Kategori ya da alt kategori ekle");
        }

        public override async Task HandleAsync(CreateCategoryCommand req, CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(req, ct), ct);
    }

    public class RenameCategory : Endpoint<RenameCategoryCommand>
    {
        private readonly IMediator _mediator;
        public RenameCategory(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Put("patient-categories/{id}");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Kategorinin adını değiştir");
        }

        public override async Task HandleAsync(RenameCategoryCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }

    public class DeactivateCategory : EndpointWithoutRequest
    {
        private readonly IMediator _mediator;
        public DeactivateCategory(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Delete("patient-categories/{id}");
            Group<AdminGroup>();
            Summary(s =>
            {
                s.Summary = "Kategoriyi pasife al";
                s.Description = "Kayıt silinmez; hastalara verilmiş etiketler kalır.";
            });
        }

        public override async Task HandleAsync(CancellationToken ct)
        {
            await _mediator.Send(new SetCategoryActiveCommand(Route<Guid>("id"), false), ct);
            await SendNoContentAsync(ct);
        }
    }

    public class ActivateCategory : EndpointWithoutRequest
    {
        private readonly IMediator _mediator;
        public ActivateCategory(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Put("patient-categories/{id}/activate");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Pasif kategoriyi yeniden aktife al");
        }

        public override async Task HandleAsync(CancellationToken ct)
        {
            await _mediator.Send(new SetCategoryActiveCommand(Route<Guid>("id"), true), ct);
            await SendNoContentAsync(ct);
        }
    }
}
