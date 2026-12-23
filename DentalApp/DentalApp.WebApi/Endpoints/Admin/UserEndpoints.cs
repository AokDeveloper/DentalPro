using DentalApp.Application.Features.Users.Commands;
using DentalApp.Application.Features.Users.Queries;
using FastEndpoints;
using MediatR;

namespace DentalApp.WebApi.Endpoints.Admin
{
    public class GetManagedUsers : EndpointWithoutRequest<GetManagedUsersResponse>
    {
        private readonly IMediator _mediator;
        public GetManagedUsers(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Get("users");
            Group<AdminGroup>();
            Summary(s => s.Summary = "Onay bekleyen ve aktif kullanıcıları listele");
        }

        public override async Task HandleAsync(CancellationToken ct)
            => await SendOkAsync(await _mediator.Send(new GetManagedUsersQuery(), ct), ct);
    }

    public class CompleteRegistration : Endpoint<CompleteRegistrationCommand>
    {
        private readonly IMediator _mediator;
        public CompleteRegistration(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Put("users/{id}/activate");
            Group<AdminGroup>();
            Summary(s =>
            {
                s.Summary = "Kaydı tamamla ve kullanıcıyı aktif et";
                s.Description = "Doktor bilgilerini kaydeder, kullanıcıya bağlar ve giriş yapmasına izin verir. Aktif kullanıcının bilgilerini günceller.";
            });
        }

        public override async Task HandleAsync(CompleteRegistrationCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }

    public class ResetPassword : Endpoint<ResetPasswordCommand>
    {
        private readonly IMediator _mediator;
        public ResetPassword(IMediator mediator) => _mediator = mediator;

        public override void Configure()
        {
            Put("users/{id}/password");
            Group<AdminGroup>();
            Summary(s =>
            {
                s.Summary = "Kullanıcının şifresini sıfırla";
                s.Description = "Yeni şifreyi (en az 6 karakter) kaydeder, eskisi geçersiz olur. Admin kendi şifresini buradan değiştiremez.";
            });
        }

        public override async Task HandleAsync(ResetPasswordCommand req, CancellationToken ct)
        {
            await _mediator.Send(req, ct);
            await SendNoContentAsync(ct);
        }
    }
}
