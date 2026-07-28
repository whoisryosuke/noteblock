# Ryosuke Project Template 2026

Monorepo for starting new web-based projects. Includes a design system and customizable UI library using Panda CSS and Base UI, and an AstroJS client or server-based app.

## Development

### Requirements

- NodeJS
- pnpm

### Local Development

1. Clone repo: `git clone git@github.com:whoisryosuke/ryosuke-project-template-2026.git`
1. Install deps: `pnpm install`
1. Start the Astro app: `pnpm start:app`

You can view the frontend at `http://localhost:1338/`.

### Design System

The design system is located in `/packages/design` in the form of design tokens and a Panda CSS preset.

If you make any changes to the design system, make sure to run the build process to see changes across other dependent packages.