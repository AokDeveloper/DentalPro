# DentalApp Web API (.NET 8) - cok asamali derleme
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
# Once sadece proje dosyalarini kopyala: paketler degismedikce restore katmani onbellekten gelir
COPY DentalApp/DentalApp.Domain/DentalApp.Domain.csproj DentalApp.Domain/
COPY DentalApp/DentalApp.Application/DentalApp.Application.csproj DentalApp.Application/
COPY DentalApp/DentalApp.Infrastructure/DentalApp.Infrastructure.csproj DentalApp.Infrastructure/
COPY DentalApp/DentalApp.Persistence/DentalApp.Persistence.csproj DentalApp.Persistence/
COPY DentalApp/DentalApp.WebApi/DentalApp.WebApi.csproj DentalApp.WebApi/
RUN dotnet restore DentalApp.WebApi/DentalApp.WebApi.csproj
COPY DentalApp/ ./
RUN dotnet publish DentalApp.WebApi/DentalApp.WebApi.csproj -c Release -o /app --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_gcServer=0
COPY --from=build /app .
# Yuklenen dosyalar (hasta fotograflari) icin klasor; docker volume buraya baglanir
RUN mkdir -p /data/uploads && chown app:app /data/uploads
# Imajdaki hazir, yetkisiz "app" kullanicisi ile calis (root degil)
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "DentalApp.WebApi.dll"]
