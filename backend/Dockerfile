FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY MonitoringDashboard.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app .
EXPOSE 5000
ENV ASPNETCORE_URLS=http://+:5000
ENV ConnectionStrings__DefaultConnection="Server=host.docker.internal;Port=3306;Database=SaaS_Monitor;User=root;Password=testingcreation@1;"
ENTRYPOINT ["dotnet", "MonitoringDashboard.dll"]
