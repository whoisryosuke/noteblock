# noteblock

Monorepo for noteblock app.

Includes:

- NestJS backend app
- Docker setup for Postgres DB
- AstroJS frontend server-based app
- Design system and customizable UI library using Panda CSS and Base UI

## Development

### Requirements

- Docker
- NodeJS
- pnpm

### Local Development

1. Clone repo.
1. Install deps: `pnpm install`
1. Generate shared DB types: `pnpm db:generate`
1. In the project root, run `docker compose up -d` to install and run the Docker container.

You can view the frontend at `http://localhost:1338/`. The frontend should hot reload, the backend will require you to refresh/fetch again.

To shut down server use `docker compose down` in project root.

If you install any dependencies, make sure to re-build the appropriate container: `docker compose build server`.

### Design System

The design system is located in `/packages/design` in the form of design tokens and a Panda CSS preset.

If you make any changes to the design system, make sure to run the build process to see changes across other dependent packages.

### Production

To run in production:

```shell
docker compose -f docker-compose.yml up
```
