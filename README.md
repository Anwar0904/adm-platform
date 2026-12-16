# ADM Platform

ADM Platform is a modern full-stack web application built with Next.js, TypeScript, and MongoDB for managing content-driven experiences and administrative workflows. It is designed as a scalable foundation for a digital brand, agency, or service platform with both public-facing pages and a structured admin-ready backend.

## Overview

This project combines a polished front end with a flexible content model, making it suitable for:

- marketing and service websites
- portfolio and case-study showcases
- blog and content publishing
- media and testimonial management
- role-based content administration

## Key Features

- Modern Next.js app router architecture
- TypeScript-first development experience
- MongoDB integration with Mongoose models
- Structured content models for blogs, portfolios, services, media, tags, and testimonials
- Environment-based configuration for database connectivity
- Reusable utilities, interfaces, validators, and services
- Organized documentation under the docs folder

## Tech Stack

- Framework: Next.js 16
- UI: React 19
- Language: TypeScript
- Styling: Tailwind CSS
- Database: MongoDB with Mongoose
- Tooling: ESLint, PostCSS

## Project Structure

```text
src/
  app/                # App router pages and API routes
  components/         # Reusable UI components
  config/             # Environment and app configuration
  constants/          # Shared constants and enums
  interfaces/         # TypeScript interfaces
  lib/                # Database and utility helpers
  models/             # Mongoose schemas and models
  repositories/       # Data access layer
  schemas/            # Structured schema definitions
  services/           # Business logic services
  types/              # Shared type definitions
  validators/         # Input validation logic
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Local development uses `MONGODB_URI` for the database connection. The
development database name defaults to `adm-website`; set `MONGODB_DB` when you
want to use a different name. For example:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/adm-website
MONGODB_DB=adm-website
```

Production must set `MONGODB_URI`, `MONGODB_DB`, `JWT_ACCESS_SECRET`, and
`JWT_REFRESH_SECRET`. Use strong, unique JWT secrets and a remotely hosted
MongoDB URI. `NEXT_PUBLIC_SITE_URL` can be set to the canonical public origin;
the source default is `https://arazidigitalmedia.com`.

For production media uploads, create a Vercel Blob store and configure its
`BLOB_READ_WRITE_TOKEN`. Local development continues to use
`public/uploads/media`.

For the required Development, Preview and Production variables, isolation rules,
and owner setup steps, see [Environment configuration](docs/ENVIRONMENT_CONFIGURATION.md).

### 3. Run the development server

```bash
npm run dev
```

Open http://localhost:3000 to view the application.

## Available Scripts

```bash
npm run dev      # Start the development server
npm run build    # Create a production build
npm run start    # Run the production build locally
npm run lint     # Run ESLint checks
npm run typecheck # Run TypeScript checks
npm test         # Run unit and security smoke tests
```

## Documentation

The repository includes structured documentation in the docs folder, covering:

- database design
- schema definitions
- content and collection planning

## Development Notes

The project is organized around a modular architecture that separates concerns across models, services, types, and UI layers. This makes it easier to extend the platform with new features, content types, and admin capabilities.

The project already includes public content, admin workflows, authentication,
media uploads, SEO, analytics, and a GitHub Actions quality workflow. Consult
the source routes and components when assessing current behavior.

## Contributing

Contributions are welcome. If you are improving the platform, consider keeping the code modular, documenting new features clearly, and aligning changes with the existing architecture.
