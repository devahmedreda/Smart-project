# Project Guide: Tracks and System Diagrams

This guide explains what each project track does, why it exists, and where its code lives. The detailed explanations are in Arabic.

## Project Tracks

| Track | File | Description |
|---|---|---|
| 1 | [Front End](01-frontend-foundation.md) | Interface structure, shared design, and language support |
| 2 | [Backend Developer](02-backend-developer-api-authentication.md) | API, login, JWT, and role permissions |
| 3 | [Public Pages and Scholarships](03-public-pages-and-scholarships.md) | Search, filters, and scholarship details |
| 4 | [Student Workflow](04-student-workflow.md) | Student profile, CV, recommendations, and applications |
| 5 | [Scholarship Provider](05-scholarship-provider.md) | Scholarship publishing and applicant review |
| 6 | [Admin Dashboard](06-administrator.md) | Provider verification, scholarship review, and reports |
| 7 | [Docker and Deployment](07-docker-deployment.md) | Running the frontend and API with persistent data |
| 8 | [Integration and Quality](08-integration-and-quality.md) | Integration points, review steps, and known limits |
| 9 | [Database](09-database.md) | Tables, relationships, ERD, and table screenshots |
| — | [System Diagrams](system-diagrams.md) | Context, data flow, use cases, ERD, and application flow |

## Diagram Files

The five original conceptual diagrams are in the [Arabic diagram PDF](../diagrams/smart-scholarships-diagrams-ar.pdf). The [System Diagrams](system-diagrams.md) file adds GitHub-rendered diagrams and an ERD that matches the current database models.

## Suggested Presentation Order

1. Start with the project overview in [Project Explanation](../frontend/شرح-المشروع.md).
2. Show the system boundaries and user roles.
3. Explain the student, provider, and administrator workflows.
4. Finish with deployment, integration, and database screenshots.

Paths such as js/pages/ and css/ refer to the smart-scholarships-frontend/ directory. Paths such as backend/app/ and docs/database/ start at the repository root.
