# Concur

> Multiple AI assistants. One shared context. One workspace.

**Architecture:** Serverless Modular Monolith  
**Platform:** Desktop-first Application  
**Repository:** Monorepo  
**Status:** Concept / Planning

---

## 1. Overview

Concur is a desktop-first AI interoperability platform designed to connect multiple compatible AI assistants into a unified workspace.

It enables users to leverage different AI assistants, agents, and compatible AI services without repeatedly transferring conversations, instructions, files, or contextual information between platforms.

Rather than replacing existing AI assistants, Concur serves as a centralized coordination, context-sharing, memory, and orchestration layer.

Users can connect their supported AI services and allow them to collaborate through authorized integrations.

Concur is designed for everyday users, students, professionals, creators, researchers, and developers.

The platform follows a Bring Your Own Agent (BYOA) approach.

Concur consists of three independent applications:

- A public-facing static marketing website.
- A native desktop application.
- A serverless cloud backend.

The desktop application is the primary interface for all product functionality.

### 1.1 Concept Diagram

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    U["User"]

    U --> C["Concur Desktop"]

    C <--> H["Concur Cloud"]

    H <--> O["OpenAI Dot"]
    H <--> G["Grok Bot"]
    H <--> B["Open Bot"]
    H <--> A["Other Compatible Assistants"]

    H <--> M["Shared Context and Memory"]
    H <--> T["Task Orchestration"]

    classDef central fill:#3f3f46,stroke:#71717a,color:#fafafa
    class C,H central
```

Assistant integrations are subject to provider capabilities,
authorization, subscription eligibility, and supported APIs or
protocols.

The diagram represents the intended interoperability model,
not a guarantee that every listed assistant currently supports
all Concur features.

---

## 2. Vision

To create a unified AI workspace where multiple assistants can
collaborate while maintaining shared context, memory, and user
intent.

Concur should make using several AI assistants feel like using
one coordinated workspace rather than several disconnected
applications.

---

## 3. Mission

- Eliminate repetitive context sharing.
- Reduce switching between AI applications.
- Enable authorized cross-assistant collaboration.
- Centralize conversations, tasks, and memory.
- Make AI interoperability accessible to non-technical users.
- Preserve user control over information and permissions.
- Complement existing AI services rather than replace them.

---

## 4. Target Audience

| Audience | Use Case |
|---|---|
| Everyday users | Personal assistance and daily productivity |
| Students | Research, studying, and organizing information |
| Professionals | Planning, writing, and knowledge management |
| Content creators | Brainstorming and content production |
| Researchers | Comparing perspectives and reviewing findings |
| Developers | Coding, debugging, and technical workflows |
| Freelancers | Managing projects and client-related tasks |
| AI power users | Coordinating multiple compatible assistants |

Concur should remain approachable even for users who have no
knowledge of APIs, MCP, webhooks, or AI agents.

---

## 5. Problem Statement

Users increasingly subscribe to or interact with several AI
platforms.

However, these platforms frequently operate independently.

Common problems include:

- Conversations are fragmented across applications.
- Users repeatedly explain the same background information.
- Context must be copied manually between assistants.
- Assistants cannot automatically access each other's results.
- Users struggle to remember which assistant handled a task.
- Long-running tasks are difficult to coordinate.
- Existing integration tools often target developers.
- Users have limited control over cross-platform memory.

Concur addresses these problems through a shared coordination
and context-management layer.

---

## 6. Proposed Solution

Concur provides a unified desktop workspace where users can:

- Connect compatible AI assistants.
- Create shared conversations.
- Maintain reusable context.
- Store and manage personal or project memory.
- Delegate tasks between assistants.
- Review assistant-generated results.
- Approve sensitive actions.
- Receive centralized notifications.
- Organize AI activity within workspaces.

Concur does not require users to understand the underlying
integration technologies.

Technical complexity is handled by the platform.

---

## 7. Product Principles

### 7.1 User First

Users should be able to connect and interact with assistants
through simple, understandable workflows.

### 7.2 Desktop First

The desktop application is the primary product experience.

### 7.3 Context First

Context should remain accessible and reusable independently
of individual assistant conversations.

### 7.4 Provider Agnostic

Concur should not be tightly coupled to one AI provider.

### 7.5 Privacy by Design

Users should control what information assistants can access.

### 7.6 Human in Control

Sensitive or consequential assistant actions should require
explicit authorization.

### 7.7 Progressive Complexity

Basic functionality should remain simple, while advanced
configuration is available when needed.

### 7.8 Integration Through Supported Interfaces

Concur should use documented, authorized integration methods
instead of relying on unofficial account scraping or
unsupported automation.

---

## 8. Core Features

### 8.1 Unified Assistant Workspace

Users can manage connected assistants from a single interface.

Features:

- Connect or disconnect assistants.
- View assistant availability.
- Manage assistant permissions.
- Inspect supported capabilities.
- Configure preferred assistants.
- Monitor assistant activity.

### 8.2 Shared Conversations

A centralized conversation experience that allows users to
interact with supported assistants.

Users can:

- Start conversations.
- Select an assistant.
- Reference another assistant's response.
- Share conversation context.
- Switch between compatible assistants.
- Request multiple perspectives.

Native conversation support depends on the provider's
available integration capabilities.

### 8.3 Shared Context

Concur maintains structured context that can be selectively
shared between assistants.

Context may include:

- Conversation history.
- User preferences.
- Project descriptions.
- Instructions.
- File references.
- Task results.
- Relevant memories.
- Workspace information.

### 8.4 Centralized Memory

Users can retain useful information across conversations and
compatible assistants.

Memory categories:

- Personal preferences.
- Frequently used instructions.
- Project knowledge.
- Important facts.
- Saved conversation summaries.
- Previous task results.

Users can inspect, edit, delete, and control memory access.

### 8.5 Cross-Assistant Task Delegation

Compatible assistants can request help from other assistants
through Concur.

Example:

1. A user asks OpenAI Dot to research a topic.
2. Dot requests assistance from Grok Bot.
3. Concur creates and tracks a delegated task.
4. Grok Bot retrieves authorized context.
5. Grok Bot completes the task.
6. Concur stores the result.
7. Dot receives or retrieves the result.
8. The user reviews the final response.

### 8.6 Task Management

Users can view:

- Pending tasks.
- Running tasks.
- Completed tasks.
- Failed tasks.
- Tasks awaiting approval.
- Assigned assistants.
- Task results.

### 8.7 Activity Center

A centralized history of significant actions, including:

- Assistant connections.
- Context updates.
- Memory changes.
- Task delegation.
- Task completion.
- Permission requests.
- Integration failures.

### 8.8 Notifications

Users receive notifications for:

- Completed tasks.
- Failed tasks.
- Required approvals.
- Disconnected assistants.
- Important workspace activity.

Notifications are stored in the cloud and displayed through
the desktop application.

Native desktop notifications are delivered when the desktop
application is running and the operating system permits them.

### 8.9 Permission Management

Users decide which assistants can:

- Read shared context.
- Search memory.
- Update memory.
- Access files.
- Delegate tasks.
- Communicate with another assistant.
- Perform external actions.

### 8.10 Workspaces

Users can organize information into separate workspaces.

Example workspaces:

- Personal.
- School.
- Work.
- Research.
- Software development.
- Creative projects.

Context and permissions are isolated by workspace.

---

## 9. Public-Facing Website

The public website introduces Concur and distributes the desktop
application.

It is a standalone, static marketing website built with
Next.js.

The website is not the Concur application itself.

### 9.1 Responsibilities

- Product introduction.
- Feature presentation.
- Supported integration information.
- Download links.
- Installation instructions.
- Documentation.
- Changelog.
- Pricing information.
- Frequently asked questions.
- Privacy policy.
- Terms of service.
- Support information.

### 9.2 Excluded Responsibilities

The public website does not contain:

- User authentication.
- User dashboards.
- User account management.
- Conversation management.
- Database connections.
- MCP servers.
- AI provider integrations.
- Task orchestration.
- Notification systems.
- Shared memory.
- Protected application APIs.
- Server-side business logic.

### 9.3 Static Architecture

The website uses Next.js static export.

Page content is generated at build time and distributed as
static HTML, CSS, JavaScript, and assets.

Public download links can reference:

- GitHub Releases.
- Public release manifests.
- Object storage.
- Content delivery networks.

No connection to the Concur application database is required.

A new website deployment is required when build-time content
changes, unless publicly available content is fetched directly
by the browser.

### 9.4 Website Pages

| Route | Purpose |
|---|---|
| `/` | Product landing page |
| `/features` | Product features |
| `/integrations` | Supported assistants |
| `/download` | Desktop downloads |
| `/pricing` | Pricing information |
| `/docs` | Product documentation |
| `/changelog` | Release history |
| `/privacy` | Privacy policy |
| `/terms` | Terms of service |
| `/contact` | Support information |

---

## 10. Application Boundaries

Concur consists of three independently deployable applications.

| Application | Responsibility |
|---|---|
| `apps/web` | Public static marketing website |
| `apps/desktop` | Primary user-facing desktop application |
| `apps/cloud` | Serverless backend and business logic |

### 10.1 Public Website

- Public content only.
- Static deployment.
- No application database.
- No protected application APIs.
- No user session.
- No production application secrets.

### 10.2 Desktop Application

- Authentication interface.
- Main application interface.
- Conversations.
- Assistant management.
- Memory management.
- Task management.
- Notifications.
- Settings.
- Local preferences and approved local caching.
- Native operating system integration.

### 10.3 Cloud Backend

- Authentication services.
- Authorization.
- Database access.
- Assistant integrations.
- MCP services.
- Webhook handling.
- Task orchestration.
- Shared memory.
- Persistent notifications.
- Durable workflows.
- File metadata and cloud storage.
- Application observability.

The desktop application never connects directly to MongoDB.

The desktop application's access to cloud data is performed
through authenticated APIs.

Authentication callbacks and authorization handoff pages,
when necessary, belong to the cloud application rather than
the public marketing website.

---

## 11. High-Level System Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    U["User"]

    subgraph Public["Public Website"]
        W["Next.js Static Website"]
        R["Public Release Distribution"]
    end

    subgraph Desktop["Desktop Application"]
        UI["React + Vite"]
        T["Tauri Runtime"]
        L["Local Storage"]
    end

    subgraph Cloud["Serverless Cloud"]
        API["Next.js API"]
        AUTH["Authentication"]
        CORE["Modular Monolith"]
        MCP["MCP Interface"]
        WH["Provider Webhooks"]
        JOB["Durable Workflows"]
    end

    subgraph Infrastructure["Managed Infrastructure"]
        DB[("MongoDB Atlas")]
        S3[("Object Storage")]
    end

    subgraph Providers["External AI Assistants"]
        O["OpenAI Dot"]
        G["Grok Bot"]
        B["Open Bot"]
        X["Other Compatible Bots"]
    end

    U --> W
    W --> R
    R -. "Download and install" .-> T

    U --> UI
    UI <--> T
    T <--> L
    UI <--> API

    API --> AUTH
    API --> CORE

    MCP <--> CORE
    WH --> CORE
    CORE <--> JOB

    CORE <--> DB
    CORE <--> S3

    O <--> MCP
    G <--> MCP
    B <--> MCP
    X <--> MCP

    JOB --> Providers
    Providers --> WH
```

The public website is isolated from the operational backend.

Only the desktop application and authorized external
integrations interact with Concur Cloud.

---

## 12. Technology Stack

### 12.1 Desktop Application

| Technology | Purpose |
|---|---|
| Tauri v2 | Native desktop application framework |
| React | User interface |
| Vite | Frontend development and bundling |
| TypeScript | Application development |
| Rust | Native desktop functionality |
| Tailwind CSS | Styling |
| shadcn/ui | UI component foundation |
| TanStack Router | Application navigation |
| TanStack Query | Cloud data fetching and caching |
| Zustand | Client-side application state |
| SQLite | Optional local application cache |
| Tauri Store | Local non-sensitive preferences |
| OS credential storage / Stronghold | Secure credential storage |
| Tauri Notifications | Native notifications |
| Tauri Updater | Desktop application updates |

### 12.2 Public Website

| Technology | Purpose |
|---|---|
| Next.js | Static marketing website |
| React | Website interface |
| TypeScript | Development |
| Tailwind CSS | Styling |
| shadcn/ui | Shared visual component foundation |
| Markdown / MDX | Documentation and content |
| Vercel | Static website hosting |

The public website uses static export.

Authentication, database SDKs, MCP, and backend business
logic are not included in this application.

### 12.3 Cloud Backend

| Technology | Purpose |
|---|---|
| Next.js Route Handlers | HTTP APIs and webhooks |
| TypeScript | Backend development |
| Better Auth | Authentication and session management |
| MongoDB Atlas | Primary application database |
| MongoDB Node.js Driver | Database access |
| TypeScript MCP SDK | Model Context Protocol implementation |
| Inngest | Durable workflows and background processing |
| Zod | Input validation and shared schemas |
| S3-compatible storage | Files and attachments |
| Pino | Structured application logging |
| Sentry | Error monitoring |
| Vercel | Serverless backend deployment |

The backend uses the Next.js Node.js runtime for routes that
require Node-compatible dependencies.

### 12.4 Development and Infrastructure

| Technology | Purpose |
|---|---|
| pnpm | Package management |
| pnpm Workspaces | Monorepo management |
| Turborepo | Optional build orchestration and caching |
| Docker Compose | Local infrastructure |
| GitHub | Source control |
| GitHub Actions | CI/CD and desktop releases |
| Vitest | TypeScript unit and integration testing |
| Playwright | Browser-based UI testing |
| Cargo Test | Rust unit and integration testing |
| ESLint | Code quality |
| Prettier | Code formatting |

---

## 13. Technology Decisions

### 13.1 Why Tauri?

Tauri provides:

- A native desktop application.
- Lightweight application architecture.
- Rust-based system functionality.
- Operating system integration.
- Native notifications.
- System tray support.
- Local file access with explicit permissions.
- Cross-platform distribution.
- Desktop update capabilities.

Tauri allows Concur to deliver a desktop-native experience
while using modern web frontend technologies.

### 13.2 Why Vite for Desktop Instead of Next.js?

The desktop application does not require server-side rendering
or a publicly accessible website runtime.

Vite is suitable because:

- Tauri loads bundled frontend assets.
- Vite supports single-page applications naturally.
- Development configuration is straightforward.
- No Next.js server runtime is required.
- Native functionality is handled through Tauri.
- Cloud APIs are provided independently.

### 13.3 Why Next.js for the Public Website?

Next.js is useful for:

- Search engine optimization.
- Static page generation.
- Product documentation.
- File-based routing.
- Website metadata.
- Social sharing metadata.
- Static asset distribution.

The website is exported as static files and does not require
a persistent Next.js server.

### 13.4 Why Next.js for the Cloud Backend?

Next.js provides:

- HTTP route handlers.
- Serverless deployment compatibility.
- Middleware and request handling.
- TypeScript support.
- Authentication callback endpoints.
- Webhook endpoints.
- Integration with managed infrastructure.

The cloud application primarily uses Next.js as an HTTP
application framework rather than as a traditional website.

### 13.5 Why MongoDB?

Concur handles data with varied structures, including:

- Conversations.
- Messages.
- Assistant capabilities.
- Context documents.
- Task payloads.
- Provider metadata.
- Memory records.
- Activity history.

MongoDB provides flexible document storage for these
structures.

Schema validation, indexes, and explicit data models remain
necessary.

### 13.6 Why Inngest?

Serverless HTTP requests should not be responsible for
unbounded or long-running background execution.

Inngest provides a dedicated workflow layer for:

- Background task execution.
- Durable workflow state.
- Retries.
- Scheduling.
- Approval waiting.
- Event-driven processing.
- Recovery and reconciliation.

### 13.7 Why a Modular Monolith?

A modular monolith simplifies early development by providing:

- One backend codebase.
- Clear business domain boundaries.
- Shared infrastructure.
- Easier local development.
- Reduced operational complexity.
- Simpler deployment.
- A path toward future service extraction.

Concur does not require microservices during its initial
development.

---

## 14. Architectural Approach

Concur follows a Serverless Modular Monolith architecture.

### 14.1 Modular Monolith

The backend is organized into independent business modules
within one deployable application.

Each module owns its:

- Domain logic.
- Application use cases.
- Data access interfaces.
- Infrastructure adapters.
- Validation rules.
- Public module contracts.

### 14.2 Serverless Infrastructure

The cloud backend uses managed, on-demand execution.

Characteristics:

- No manually managed permanent application server.
- Managed database infrastructure.
- Stateless request handling.
- Event-driven background execution.
- Horizontal scaling through managed infrastructure.
- Usage-dependent operational costs.

### 14.3 Serverless Does Not Mean Backendless

Concur still requires a backend.

The backend manages:

- Security.
- Authentication.
- Shared context.
- Durable state.
- Assistant coordination.
- External integrations.

Serverless describes the deployment and execution model,
not the absence of server-side functionality.

### 14.4 Advantages

- Lower initial infrastructure maintenance.
- Independent deployment from the desktop application.
- Automatic scaling where supported.
- Shared context remains available across devices.
- Cloud-compatible integrations remain accessible when the
  desktop application is closed.
- Reduced operational overhead for the initial product.

### 14.5 Trade-offs

- Cold starts.
- Execution duration limits.
- Managed service dependencies.
- Potentially unpredictable usage costs.
- More complex durable asynchronous processing.
- Database connection management.
- Limitations for persistent connections.
- Local-device tasks cannot continue when their required
  local process is unavailable.

These trade-offs should be measured through proof-of-concept
testing before committing to production infrastructure.

---

## 15. Architectural Design Principles

- Separation of concerns.
- Domain-oriented modularity.
- Dependency inversion.
- Explicit module boundaries.
- Stateless HTTP request handling.
- Durable persistent state.
- Infrastructure abstraction.
- Provider-independent contracts.
- Event-driven processing.
- Secure-by-default access.
- Idempotent operations.
- Incremental scalability.

Business logic must not be tightly coupled to:

- Next.js.
- MongoDB.
- Inngest.
- A specific AI provider.
- The desktop user interface.

These technologies should be accessed through appropriate
interfaces and infrastructure adapters.

---

## 16. Application Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart LR
    subgraph Web["apps/web"]
        W["Static Website"]
    end

    subgraph Desktop["apps/desktop"]
        D["React UI"]
        S["Client Services"]
        T["Tauri Native Runtime"]

        D --> S
        D --> T
    end

    subgraph Cloud["apps/cloud"]
        A["HTTP API"]
        M["Business Modules"]
        I["Infrastructure"]
        F["Durable Workflows"]

        A --> M
        M --> I
        F --> M
    end

    subgraph Shared["Shared Packages"]
        C["Contracts"]
        U["UI Components"]
        P["API Client"]
    end

    W -.-> U

    D -.-> U
    D -.-> C
    S -.-> P

    P -.-> C
    A -.-> C

    S -->|"Authenticated HTTPS"| A
```

The public website does not interact with the cloud application
at runtime.

Shared packages provide reusable code without introducing
runtime dependencies between the website and backend.

---

## 17. Modular Monolith Structure

Each cloud business module follows a layered structure.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    P["Presentation / Transport"]
    A["Application Layer"]
    D["Domain Layer"]
    I["Infrastructure Layer"]
    E["External Services"]

    P --> A
    A --> D
    I --> D
    I --> A
    I --> E
```

### 17.1 Domain Layer

Contains:

- Entities.
- Domain value objects.
- Business rules.
- Domain events.
- Repository interfaces.

The domain layer should remain independent of infrastructure
frameworks.

### 17.2 Application Layer

Contains:

- Use cases.
- Commands.
- Queries.
- Application services.
- Authorization checks.
- Orchestration interfaces.

### 17.3 Infrastructure Layer

Contains:

- Database repository implementations.
- External API adapters.
- Event publishers.
- Storage implementations.
- Infrastructure-specific configuration.

### 17.4 Presentation Layer

Contains:

- HTTP route handlers.
- MCP tool handlers.
- Webhook handlers.
- Request validation.
- Response serialization.

These entry points call application use cases rather than
implementing business logic directly.

---

## 18. Business Modules

| Module | Responsibility |
|---|---|
| Auth | Identity and session integration |
| Users | User profiles and preferences |
| Workspaces | Workspace ownership and isolation |
| Assistants | Connected assistant management |
| Conversations | Conversations and messages |
| Memory | Shared persistent context |
| Tasks | Task creation and lifecycle |
| Orchestration | Cross-assistant coordination |
| Approvals | Human-in-the-loop authorization |
| Notifications | Persistent user notifications |
| Activity | User-facing activity history and audit records |

### 18.1 Module Communication

Modules communicate through:

- Public application interfaces.
- Explicit application services.
- Domain events.
- Integration events.

Modules should not:

- Directly import another module's private implementation.
- Directly modify another module's database collections.
- Depend on circular imports.
- Bypass another module's authorization rules.

---

## 19. Assistant Integration Architecture

Concur uses a provider adapter pattern.

Each AI provider exposes different integration capabilities.

The adapter translates provider-specific behavior into a
consistent Concur interface.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    O["Concur Orchestration"]
    R["Provider Registry"]
    I["Assistant Provider Interface"]

    O --> R
    R --> I

    I --> A["OpenAI Adapter"]
    I --> B["Grok Adapter"]
    I --> C["Open Bot Adapter"]
    I --> D["Generic Adapter"]

    A <--> OA["OpenAI Integration"]
    B <--> GR["Grok Integration"]
    C <--> OB["Open Bot Integration"]
    D <--> OT["Other Compatible Providers"]
```

### 19.1 Provider Capabilities

An assistant may support one or more capabilities:

- Reading context.
- Updating context.
- Receiving messages.
- Receiving delegated tasks.
- Sending task results.
- Remote MCP tools.
- Event-triggered execution.
- Webhook-triggered execution.
- Direct conversational requests.
- File processing.

Not every provider supports every capability.

### 19.2 Provider Interface

```typescript
export interface AssistantCapabilities {
  readContext: boolean;
  writeContext: boolean;
  receiveMessages: boolean;
  receiveTasks: boolean;
  eventTriggers: boolean;
  webhookTriggers: boolean;
  streaming: boolean;
  fileAccess: boolean;
}

export interface AssistantProvider {
  readonly id: string;

  getCapabilities(
    connectionId: string
  ): Promise<AssistantCapabilities>;

  validateConnection(
    connectionId: string
  ): Promise<boolean>;

  dispatchTask(
    request: DispatchTaskRequest
  ): Promise<DispatchTaskResult>;
}
```

The provider interface is illustrative and should evolve
through actual integration testing.

Unsupported capabilities should be disabled instead of
simulated through unsupported techniques.

### 19.3 Bring Your Own Agent

Concur allows users to connect existing compatible AI
services where authorized integration methods are available.

An existing consumer AI subscription does not automatically
provide:

- API credits.
- Unrestricted programmatic access.
- External automation permissions.
- Access to complete conversation history.
- Support for remote task dispatch.

Users must meet the relevant provider requirements.

Additional API charges may apply.

---

## 20. Model Context Protocol Architecture

MCP provides a standardized interface through which compatible
assistants can access Concur tools and context.

Concur Cloud acts as a remotely accessible MCP server.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    A["Compatible AI Assistant"]
    M["Concur Remote MCP Server"]
    H["Authentication and Authorization"]
    R["MCP Tool Registry"]
    U["Application Use Cases"]

    A <--> M
    M --> H
    H --> R
    R --> U

    U --> C["Context Module"]
    U --> MEM["Memory Module"]
    U --> T["Tasks Module"]
    U --> O["Orchestration Module"]
    U --> P["Approvals Module"]
```

### 20.1 Proposed MCP Tools

| Tool | Purpose |
|---|---|
| `get_context` | Retrieve authorized context |
| `search_memory` | Search shared memory |
| `update_context` | Update shared context |
| `list_assistants` | Discover available assistants |
| `send_message` | Request delivery of a message |
| `delegate_task` | Assign a task |
| `get_pending_tasks` | Retrieve assigned tasks |
| `claim_task` | Claim an available task |
| `get_task_status` | Retrieve task progress |
| `update_task_status` | Report task progress |
| `submit_result` | Submit a task result |
| `request_approval` | Request user authorization |
| `get_permissions` | Retrieve granted permissions |

### 20.2 Transport

Prefer supported remote MCP transport mechanisms suitable
for the deployment environment.

The cloud application must not assume that a long-lived MCP
connection can remain active indefinitely in a serverless
function.

Persistent task and session information should be stored in
durable infrastructure where required.

### 20.3 MCP Limitations

MCP alone does not guarantee:

- Autonomous execution.
- Assistant-to-assistant communication.
- Background execution.
- Access to existing assistant history.
- Automatic push notifications.
- Compatibility with every AI service.

Provider-supported invocation and event mechanisms are still
required.

### 20.4 Proposed Provider Integration Methods

| Provider | Proposed Integration |
|---|---|
| OpenAI Dot | Authorized MCP tools and supported MCP Events |
| Grok Bot | Remote MCP tools and supported routine triggers |
| Open Bot | Future capability investigation |
| Other assistants | Supported MCP, APIs, or webhooks |

Each integration must pass a proof of concept before being
advertised as supported.

---

## 21. Shared Context Architecture

Concur maintains a structured context model rather than
indiscriminately forwarding complete conversations.

### 21.1 Context Sources

- User-provided profile information.
- Shared workspace information.
- Conversation summaries.
- Selected conversation messages.
- User instructions.
- Approved memories.
- Task descriptions.
- Previous task results.
- File references.

### 21.2 Context Assembly

When an assistant requests context, Concur:

1. Authenticates the requesting assistant.
2. Determines the authorized workspace.
3. Checks the granted permissions.
4. Retrieves relevant information.
5. Filters sensitive or restricted content.
6. Builds a bounded context payload.
7. Records significant access activity.
8. Returns the authorized payload.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    A["Context Request"]
    P["Permission Check"]
    R["Context Retrieval"]
    F["Privacy and Relevance Filter"]
    B["Context Builder"]
    C["Authorized Context Payload"]

    A --> P
    P --> R

    R --> M["Shared Memory"]
    R --> H["Conversation History"]
    R --> T["Task Results"]
    R --> W["Workspace Metadata"]

    M --> F
    H --> F
    T --> F
    W --> F

    F --> B
    B --> C
```

### 21.3 Context Model

```typescript
interface SharedContext {
  id: string;
  workspaceId: string;
  sourceType: string;
  sourceId?: string;
  title: string;
  content: string;
  visibility: "private" | "shared" | "restricted";
  allowedAssistantIds: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
```

### 21.4 Context Management Principles

- Share only relevant information.
- Avoid unrestricted conversation forwarding.
- Preserve information provenance.
- Respect workspace boundaries.
- Allow users to revoke access.
- Record important context modifications.
- Enforce context-size limits.

---

## 22. Shared Memory Architecture

Memory is persisted independently of individual assistants.

### 22.1 Memory Categories

- Personal memory.
- Workspace memory.
- Project memory.
- Conversation summaries.
- Task-generated knowledge.
- User-managed instructions.

### 22.2 Memory Record

```typescript
interface MemoryRecord {
  id: string;
  workspaceId: string;
  category: string;
  content: string;
  tags: string[];
  sourceType: string;
  sourceId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
```

### 22.3 Memory Lifecycle

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart LR
    A["Capture"]
    B["Validate"]
    C["Store"]
    D["Retrieve"]
    E["Use"]
    F["Review"]
    G["Update or Delete"]

    A --> B --> C --> D --> E --> F --> G
    G --> C
```

### 22.4 Memory Retrieval

The initial implementation may use:

- Workspace filtering.
- Metadata filtering.
- Tags.
- Keyword search.
- Conversation summaries.

Semantic retrieval and vector search can be introduced
when justified by real usage.

### 22.5 Memory Ownership

Memory remains under user control.

Assistants receive permission to read or modify memory.

They do not receive unrestricted ownership of it.

---

## 23. Task Orchestration

Concur coordinates tasks between compatible assistants.

### 23.1 Task Lifecycle

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%
stateDiagram-v2
    [*] --> Pending

    Pending --> AwaitingApproval
    Pending --> Queued
    Pending --> Cancelled

    AwaitingApproval --> Queued
    AwaitingApproval --> Cancelled

    Queued --> Dispatched
    Queued --> Retrying
    Queued --> Failed
    Queued --> Cancelled

    Dispatched --> Running
    Dispatched --> TimedOut
    Dispatched --> Failed

    Running --> Completed
    Running --> Retrying
    Running --> TimedOut
    Running --> Failed
    Running --> Cancelled

    TimedOut --> Retrying
    TimedOut --> Failed

    Retrying --> Queued

    Completed --> [*]
    Failed --> [*]
    Cancelled --> [*]
```

### 23.2 Task States

- Pending.
- Awaiting approval.
- Queued.
- Dispatched.
- Running.
- Retrying.
- Completed.
- Failed.
- Cancelled.
- Timed out.

### 23.3 Task Model

```typescript
interface Task {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  status: string;

  requestedBy: {
    type: "user" | "assistant";
    id: string;
  };

  assignedAssistantId: string;
  parentTaskId?: string;

  contextReferences: string[];
  resultReference?: string;

  idempotencyKey: string;
  attemptCount: number;
  maxAttempts: number;
  delegationDepth: number;

  createdAt: string;
  updatedAt: string;
  deadlineAt?: string;
  completedAt?: string;
}
```

### 23.4 Delegation Limits

To prevent uncontrolled assistant interactions:

- Limit delegation depth.
- Limit retries.
- Limit task duration.
- Limit concurrent tasks.
- Prevent circular delegation.
- Enforce workspace quotas.
- Enforce user-defined permissions.
- Require approval where appropriate.
- Support task cancellation.

---

## 24. Cross-Assistant Communication Flow

Example: OpenAI Dot delegates a research task to Grok Bot.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","actorBkg":"#27272a","actorBorder":"#52525b","actorTextColor":"#e4e4e7","signalColor":"#a1a1aa","signalTextColor":"#e4e4e7","activationBkgColor":"#3f3f46","activationBorderColor":"#71717a"}}}%%
sequenceDiagram
    participant U as User
    participant O as OpenAI Dot
    participant C as Concur Cloud
    participant DB as MongoDB
    participant W as Workflow Engine
    participant G as Grok Bot

    U->>O: Request research
    O->>C: Delegate task through MCP

    C->>C: Validate permissions
    C->>DB: Save task and outbox event
    C-->>O: Return task ID

    C->>W: Publish durable task event
    W->>G: Authorized routine trigger

    G->>C: Claim task through MCP
    G->>C: Request authorized context
    C->>DB: Retrieve context
    C-->>G: Return context

    G->>G: Perform research
    G->>C: Submit result through MCP

    C->>DB: Persist result and completion
    C->>DB: Store notification

    C->>W: Publish task completed event
    W-->>O: Notify through supported event mechanism

    O->>C: Retrieve completed result
    C-->>O: Return result
    O-->>U: Present research
```

This flow represents an intended integration pattern.

If a provider cannot receive completion events, the result
can instead be retrieved through supported polling or an
explicit user interaction.

The desktop application is not required to remain open for
supported cloud-only operations.

---

## 25. Event-Driven and Durable Workflow Architecture

Serverless requests should return promptly after recording
the required persistent state.

Long-running work is delegated to durable workflows.

### 25.1 Event Examples

```text
assistant.connected
assistant.disconnected

conversation.created
message.created

memory.created
memory.updated

task.created
task.queued
task.dispatched
task.claimed
task.completed
task.failed
task.cancelled
task.timed_out

approval.requested
approval.granted
approval.rejected

notification.created
notification.read
```

### 25.2 Workflow Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    A["HTTP / MCP / Webhook Request"]
    U["Application Use Case"]

    subgraph Database["MongoDB Transaction"]
        T["Task Record"]
        O["Outbox Event"]
    end

    P["Outbox Publisher"]
    W["Inngest Workflow"]
    I["Provider Adapter"]
    R["Result Handler"]
    N["Persistent Notification"]
    S["Scheduled Reconciliation"]

    A --> U
    U --> T
    U --> O

    O --> P
    P --> W
    W --> I
    I --> R
    R --> T
    R --> N

    S --> O
    S --> T
```

### 25.3 Transactional Outbox

To reduce the risk of persisted tasks losing their associated
workflow events:

1. Create or update the business record.
2. Create an outbox event in the same database transaction.
3. Commit the transaction.
4. Publish the event to Inngest.
5. Mark the outbox event as published.

If publishing fails, a reconciliation workflow retries the
unpublished event.

### 25.4 Idempotency

Repeated requests and duplicate events must not create
unintended duplicate tasks or side effects.

Use:

- Idempotency keys.
- Unique database indexes.
- Conditional state transitions.
- Workflow step identifiers.
- Provider request identifiers where supported.
- Duplicate webhook detection.

An unknown external dispatch outcome should not automatically
be treated as a confirmed failure.

Reconcile the provider state before repeating potentially
non-idempotent operations.

### 25.5 Workflow Recovery

Scheduled workflows should detect:

- Unpublished outbox events.
- Stale tasks.
- Expired task claims.
- Interrupted workflows.
- Unconfirmed provider dispatches.
- Missing completion results.

Recovery must not depend on a user sending another request.

---

## 26. Monorepo Folder and File Structure

Concur uses a pnpm-based monorepo containing three applications
and reusable shared packages.

```text
concur/
│
├── apps/
│   │
│   ├── web/
│   │   ├── public/
│   │   │   ├── images/
│   │   │   ├── icons/
│   │   │   └── logos/
│   │   │
│   │   ├── content/
│   │   │   ├── docs/
│   │   │   └── changelog/
│   │   │
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── globals.css
│   │   │   │   │
│   │   │   │   ├── features/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── integrations/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── download/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── pricing/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── docs/
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   └── [...slug]/
│   │   │   │   │       └── page.tsx
│   │   │   │   ├── changelog/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── privacy/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── terms/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── contact/
│   │   │   │   │   └── page.tsx
│   │   │   │   │
│   │   │   │   ├── sitemap.ts
│   │   │   │   ├── robots.ts
│   │   │   │   └── opengraph-image.png
│   │   │   │
│   │   │   ├── features/
│   │   │   │   ├── marketing/
│   │   │   │   │   ├── components/
│   │   │   │   │   └── sections/
│   │   │   │   └── downloads/
│   │   │   │       ├── components/
│   │   │   │       └── release-manifest.ts
│   │   │   │
│   │   │   ├── components/
│   │   │   ├── config/
│   │   │   └── lib/
│   │   │
│   │   ├── .env.example
│   │   ├── next.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── desktop/
│   │   ├── public/
│   │   │
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   │
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   │   ├── components/
│   │   │   │   │   ├── hooks/
│   │   │   │   │   ├── services/
│   │   │   │   │   └── types.ts
│   │   │   │   ├── onboarding/
│   │   │   │   ├── assistants/
│   │   │   │   ├── conversations/
│   │   │   │   ├── memory/
│   │   │   │   ├── tasks/
│   │   │   │   ├── approvals/
│   │   │   │   ├── notifications/
│   │   │   │   ├── activity/
│   │   │   │   └── settings/
│   │   │   │
│   │   │   ├── routes/
│   │   │   │   ├── __root.tsx
│   │   │   │   ├── index.tsx
│   │   │   │   ├── login.tsx
│   │   │   │   ├── onboarding.tsx
│   │   │   │   ├── conversations.tsx
│   │   │   │   ├── assistants.tsx
│   │   │   │   ├── memory.tsx
│   │   │   │   ├── tasks.tsx
│   │   │   │   ├── activity.tsx
│   │   │   │   ├── notifications.tsx
│   │   │   │   └── settings.tsx
│   │   │   │
│   │   │   ├── components/
│   │   │   ├── layouts/
│   │   │   │   ├── app-layout.tsx
│   │   │   │   └── auth-layout.tsx
│   │   │   │
│   │   │   ├── services/
│   │   │   │   ├── api.ts
│   │   │   │   ├── auth.ts
│   │   │   │   └── native.ts
│   │   │   │
│   │   │   ├── stores/
│   │   │   │   ├── app.store.ts
│   │   │   │   ├── auth.store.ts
│   │   │   │   └── preferences.store.ts
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   ├── query-client.ts
│   │   │   │   ├── router.ts
│   │   │   │   └── utils.ts
│   │   │   │
│   │   │   ├── config/
│   │   │   │   └── env.ts
│   │   │   │
│   │   │   ├── App.tsx
│   │   │   ├── main.tsx
│   │   │   └── globals.css
│   │   │
│   │   ├── src-tauri/
│   │   │   ├── capabilities/
│   │   │   │   └── default.json
│   │   │   ├── icons/
│   │   │   ├── src/
│   │   │   │   ├── commands/
│   │   │   │   │   ├── mod.rs
│   │   │   │   │   ├── auth.rs
│   │   │   │   │   ├── files.rs
│   │   │   │   │   └── system.rs
│   │   │   │   │
│   │   │   │   ├── storage/
│   │   │   │   │   ├── mod.rs
│   │   │   │   │   ├── secure.rs
│   │   │   │   │   └── cache.rs
│   │   │   │   │
│   │   │   │   ├── shortcuts.rs
│   │   │   │   ├── tray.rs
│   │   │   │   ├── notifications.rs
│   │   │   │   ├── lib.rs
│   │   │   │   └── main.rs
│   │   │   │
│   │   │   ├── build.rs
│   │   │   ├── Cargo.toml
│   │   │   ├── Cargo.lock
│   │   │   └── tauri.conf.json
│   │   │
│   │   ├── .env.example
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── cloud/
│       ├── src/
│       │   ├── app/
│       │   │   ├── layout.tsx
│       │   │   │
│       │   │   ├── api/
│       │   │   │   ├── auth/
│       │   │   │   │   └── [...all]/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── desktop/
│       │   │   │   │   └── token/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── users/
│       │   │   │   │   └── route.ts
│       │   │   │   ├── workspaces/
│       │   │   │   │   └── route.ts
│       │   │   │   ├── assistants/
│       │   │   │   │   ├── route.ts
│       │   │   │   │   └── [id]/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── conversations/
│       │   │   │   │   ├── route.ts
│       │   │   │   │   └── [id]/
│       │   │   │   │       └── messages/
│       │   │   │   │           └── route.ts
│       │   │   │   ├── memory/
│       │   │   │   │   └── route.ts
│       │   │   │   ├── tasks/
│       │   │   │   │   ├── route.ts
│       │   │   │   │   └── [id]/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── approvals/
│       │   │   │   │   └── route.ts
│       │   │   │   ├── notifications/
│       │   │   │   │   └── route.ts
│       │   │   │   ├── activity/
│       │   │   │   │   └── route.ts
│       │   │   │   ├── mcp/
│       │   │   │   │   └── route.ts
│       │   │   │   ├── webhooks/
│       │   │   │   │   ├── openai/
│       │   │   │   │   │   └── route.ts
│       │   │   │   │   └── grok/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── inngest/
│       │   │   │   │   └── route.ts
│       │   │   │   └── health/
│       │   │   │       └── route.ts
│       │   │   │
│       │   │   └── auth/
│       │   │       └── authorize/
│       │   │           └── page.tsx
│       │   │
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── users/
│       │   │   ├── workspaces/
│       │   │   ├── assistants/
│       │   │   ├── conversations/
│       │   │   ├── memory/
│       │   │   ├── tasks/
│       │   │   ├── orchestration/
│       │   │   ├── approvals/
│       │   │   ├── notifications/
│       │   │   └── activity/
│       │   │
│       │   ├── integrations/
│       │   │   └── providers/
│       │   │       ├── provider.interface.ts
│       │   │       ├── provider.registry.ts
│       │   │       ├── openai/
│       │   │       │   ├── openai.provider.ts
│       │   │       │   └── openai.config.ts
│       │   │       ├── grok/
│       │   │       │   ├── grok.provider.ts
│       │   │       │   └── grok.config.ts
│       │   │       ├── openbot/
│       │   │       └── generic/
│       │   │
│       │   ├── mcp/
│       │   │   ├── server.ts
│       │   │   ├── transport.ts
│       │   │   ├── authenticate.ts
│       │   │   ├── authorize.ts
│       │   │   ├── tool-registry.ts
│       │   │   ├── events/
│       │   │   └── tools/
│       │   │       ├── context.tools.ts
│       │   │       ├── memory.tools.ts
│       │   │       ├── assistant.tools.ts
│       │   │       ├── task.tools.ts
│       │   │       └── approval.tools.ts
│       │   │
│       │   ├── workflows/
│       │   │   ├── client.ts
│       │   │   ├── events.ts
│       │   │   └── functions/
│       │   │       ├── dispatch-task.ts
│       │   │       ├── deliver-message.ts
│       │   │       ├── process-task-result.ts
│       │   │       ├── deliver-provider-event.ts
│       │   │       ├── await-approval.ts
│       │   │       ├── recover-outbox-events.ts
│       │   │       ├── reconcile-stale-tasks.ts
│       │   │       └── send-notification.ts
│       │   │
│       │   ├── infrastructure/
│       │   │   ├── database/
│       │   │   │   └── index.ts
│       │   │   ├── mongodb/
│       │   │   │   ├── client.ts
│       │   │   │   ├── collections.ts
│       │   │   │   ├── indexes.ts
│       │   │   │   └── transaction.ts
│       │   │   ├── events/
│       │   │   │   ├── outbox.repository.ts
│       │   │   │   └── event-publisher.ts
│       │   │   ├── security/
│       │   │   │   ├── encryption.ts
│       │   │   │   ├── credentials.ts
│       │   │   │   └── rate-limit.ts
│       │   │   ├── storage/
│       │   │   │   └── s3.client.ts
│       │   │   └── observability/
│       │   │       ├── logger.ts
│       │   │       └── sentry.ts
│       │   │
│       │   ├── composition/
│       │   │   ├── container.ts
│       │   │   └── repositories.ts
│       │   │
│       │   ├── config/
│       │   │   └── env.ts
│       │   │
│       │   └── shared/
│       │       ├── errors/
│       │       ├── types/
│       │       ├── events/
│       │       └── utils/
│       │
│       ├── tests/
│       │   ├── integration/
│       │   └── fixtures/
│       │
│       ├── .env.example
│       ├── next.config.ts
│       ├── tsconfig.json
│       └── package.json
│
├── packages/
│   ├── contracts/
│   │   ├── src/
│   │   │   ├── schemas/
│   │   │   ├── types/
│   │   │   ├── events/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── api-client/
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── errors.ts
│   │   │   ├── endpoints/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── ui/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── styles/
│   │   │   ├── tokens/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── config/
│       ├── eslint/
│       ├── typescript/
│       └── package.json
│
├── docs/
│   ├── concept.md
│   ├── architecture.md
│   ├── development.md
│   ├── deployment.md
│   └── adr/
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── security.yml
│       ├── deploy-web.yml
│       ├── deploy-cloud.yml
│       └── release-desktop.yml
│
├── compose.yaml
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── turbo.json
├── package.json
├── .gitignore
└── README.md
```

This structure represents the intended architectural boundaries.

Modules should be created incrementally as features are
implemented. Empty layers and speculative abstractions are
not required during initial development.

### 26.1 Individual Business Module Example

```text
modules/tasks/
│
├── domain/
│   ├── entities/
│   │   └── task.entity.ts
│   ├── repositories/
│   │   └── task.repository.ts
│   ├── events/
│   │   └── task.events.ts
│   └── task-status.ts
│
├── application/
│   ├── use-cases/
│   │   ├── create-task.use-case.ts
│   │   ├── get-task.use-case.ts
│   │   ├── claim-task.use-case.ts
│   │   ├── complete-task.use-case.ts
│   │   └── cancel-task.use-case.ts
│   └── ports/
│       └── task-dispatcher.ts
│
├── infrastructure/
│   ├── mongodb-task.repository.ts
│   └── task.mapper.ts
│
├── tests/
│   └── create-task.test.ts
│
└── index.ts
```

---

## 27. Shared Package Responsibilities

### 27.1 `packages/contracts`

Contains shared:

- API request schemas.
- API response schemas.
- TypeScript types.
- Validation schemas.
- Public event definitions.

This package must not import backend infrastructure.

### 27.2 `packages/api-client`

Contains:

- Typed HTTP requests.
- Authentication token handling interfaces.
- API endpoint definitions.
- Response validation.
- API error normalization.

Used primarily by the desktop application.

The public marketing website does not require this package.

### 27.3 `packages/ui`

Contains:

- Reusable UI components.
- Design tokens.
- Typography.
- Buttons.
- Forms.
- Dialogs.
- Common visual primitives.

Components must remain compatible with both Next.js and
React/Vite.

Privileged desktop commands, cloud authentication services,
and backend infrastructure do not belong in this package.

### 27.4 `packages/config`

Contains shared:

- TypeScript configurations.
- ESLint configurations.
- Formatting conventions.

### 27.5 Dependency Rules

| Package | Allowed Consumers |
|---|---|
| `@concur/contracts` | Desktop, Cloud, API Client |
| `@concur/api-client` | Desktop |
| `@concur/ui` | Desktop, Web |
| `@concur/config` | All applications and packages |

Applications should not directly import source files from
other applications.

---

## 28. Monorepo Configuration

### 28.1 Workspace Configuration

`pnpm-workspace.yaml`

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

### 28.2 Root Package Configuration

`package.json`

```json
{
  "name": "concur",
  "private": true,
  "scripts": {
    "dev:web": "pnpm --filter @concur/web dev",
    "dev:cloud": "pnpm --filter @concur/cloud dev",
    "dev:desktop": "pnpm --filter @concur/desktop tauri dev",
    "dev:desktop:ui": "pnpm --filter @concur/desktop dev",
    "build:web": "pnpm --filter @concur/web build",
    "build:cloud": "pnpm --filter @concur/cloud build",
    "build:desktop": "pnpm --filter @concur/desktop tauri build",
    "lint": "pnpm -r --if-present lint",
    "typecheck": "pnpm -r --if-present typecheck",
    "test": "pnpm -r --if-present test"
  }
}
```

### 28.3 Application Package Names

```text
@concur/web
@concur/desktop
@concur/cloud
```

### 28.4 Shared Package Names

```text
@concur/contracts
@concur/api-client
@concur/ui
@concur/config
```

Applications consume local packages using pnpm workspace
dependencies.

Example:

```json
{
  "dependencies": {
    "@concur/contracts": "workspace:*",
    "@concur/api-client": "workspace:*",
    "@concur/ui": "workspace:*"
  }
}
```

Turborepo can be introduced for build caching and task
orchestration when the repository grows.

---

## 29. Desktop Application Configuration

### 29.1 Vite Configuration

`apps/desktop/vite.config.ts`

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  clearScreen: false,

  server: {
    port: 1420,
    strictPort: true,

    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
});
```

Additional plugins, aliases, and shared package configuration
should be introduced as required.

### 29.2 Desktop Package Scripts

`apps/desktop/package.json`

```json
{
  "name": "@concur/desktop",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "tauri": "tauri",
    "typecheck": "tsc --noEmit"
  }
}
```

### 29.3 Desktop Environment Variables

`apps/desktop/.env.example`

```env
VITE_CONCUR_API_URL=http://localhost:3001/api
VITE_CONCUR_CLOUD_URL=http://localhost:3001
VITE_CONCUR_WEBSITE_URL=http://localhost:3000
```

Variables prefixed with `VITE_` are exposed to frontend code.

Never place the following in desktop environment variables:

- MongoDB credentials.
- Authentication signing secrets.
- OAuth client secrets.
- Provider service credentials.
- Storage service credentials.
- Inngest signing keys.

### 29.4 Tauri Configuration

Relevant configuration in:

`apps/desktop/src-tauri/tauri.conf.json`

```json
{
  "productName": "Concur",
  "version": "0.1.0",
  "identifier": "com.concur.desktop",
  "build": {
    "beforeDevCommand": "pnpm dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "pnpm build",
    "frontendDist": "../dist"
  }
}
```

This is a configuration excerpt, not the complete production
Tauri configuration.

Window settings, security policies, capabilities, bundle
configuration, icons, and updater configuration should be
defined separately.

### 29.5 Native Desktop Responsibilities

Rust and Tauri handle:

- Native window management.
- System tray.
- Global shortcuts.
- Secure storage.
- Local file selection.
- Native notifications.
- Application updates.
- Authorized filesystem interactions.

React handles the primary user interface.

Cloud business logic remains in `apps/cloud`.

---

## 30. Web and Cloud Configuration

### 30.1 Static Website Configuration

`apps/web/next.config.ts`

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",

  images: {
    unoptimized: true,
  },

  transpilePackages: ["@concur/ui"],
};

export default nextConfig;
```

Static build output:

```text
apps/web/out/
```

Dynamic documentation routes must be generated at build time
using compatible static generation methods.

Features requiring a request-time Next.js server must not
be used in this application.

### 30.2 Website Package Scripts

`apps/web/package.json`

```json
{
  "name": "@concur/web",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "typecheck": "tsc --noEmit"
  }
}
```

### 30.3 Website Environment Variables

`apps/web/.env.example`

```env
NEXT_PUBLIC_WEBSITE_URL=http://localhost:3000
NEXT_PUBLIC_RELEASE_MANIFEST_URL=
NEXT_PUBLIC_DOWNLOADS_BASE_URL=
```

Only public configuration is stored in this application.

No application database URL, session secret, provider
credentials, or protected cloud API configuration is needed.

### 30.4 Cloud Backend Configuration

`apps/cloud/next.config.ts`

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@concur/contracts"],
};

export default nextConfig;
```

The cloud application does not use static export.

It requires a serverless runtime for:

- HTTP requests.
- Authentication.
- MCP tools.
- Webhooks.
- Database operations.
- Workflow invocation.

### 30.5 Cloud Package Scripts

`apps/cloud/package.json`

```json
{
  "name": "@concur/cloud",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3001",
    "build": "next build",
    "start": "next start --port 3001",
    "typecheck": "tsc --noEmit"
  }
}
```

### 30.6 Cloud Environment Variables

`apps/cloud/.env.example`

```env
# Application
NODE_ENV=development
APP_URL=http://localhost:3001
WEBSITE_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/?replicaSet=rs0&directConnection=true
MONGODB_DATABASE=concur

# Authentication
BETTER_AUTH_URL=http://localhost:3001
BETTER_AUTH_SECRET=

# Optional OAuth integration
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Credential encryption
CREDENTIAL_ENCRYPTION_KEY=

# Durable workflows
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=

# Object storage
S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=

# Observability
SENTRY_DSN=
LOG_LEVEL=info
```

These are proposed configuration variables.

Specific requirements depend on the selected authentication,
workflow, storage, and provider implementations.

Production secrets must be stored in managed deployment
environment variables or a dedicated secret manager.

### 30.7 Deployment Separation

The website and cloud backend use separate Vercel projects.

| Project | Root Directory | Runtime |
|---|---|---|
| Concur Web | `apps/web` | Static hosting |
| Concur Cloud | `apps/cloud` | Serverless functions |

Suggested domain structure:

```text
concur.example          -> Static website
api.concur.example      -> Cloud application
downloads.concur.example -> Public release assets
```

Domains are illustrative.

---

## 31. Local Development Environment

### 31.1 Local Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    DEV["Developer"]

    DEV --> WEB["Static Website :3000"]
    DEV --> DESK["Tauri Desktop Window"]
    DEV --> CLOUD["Cloud API :3001"]

    DESK <--> VITE["Vite Dev Server :1420"]
    VITE <--> CLOUD

    CLOUD <--> DB[("MongoDB :27017")]
    CLOUD <--> ING["Inngest Dev Server"]
```

### 31.2 Local Development Ports

| Service | Port |
|---|---:|
| Public website | 3000 |
| Cloud backend | 3001 |
| Desktop Vite development server | 1420 |
| MongoDB | 27017 |
| Inngest development server | 8288 |

The public website may run independently of all application
infrastructure.

### 31.3 Development Requirements

- Node.js.
- pnpm.
- Rust toolchain.
- Cargo.
- Tauri system dependencies.
- Git.
- Docker Desktop or Docker Engine for local infrastructure.

For Windows:

- Microsoft C++ Build Tools.
- Microsoft Edge WebView2 Runtime.
- Rust MSVC toolchain.

### 31.4 Install Dependencies

From the repository root:

```bash
pnpm install
```

### 31.5 Run the Public Website

```bash
pnpm dev:web
```

Open:

```text
http://localhost:3000
```

No backend or database is required.

### 31.6 Run the Cloud Backend

Start configured local infrastructure:

```bash
docker compose up -d
```

Initialize the local MongoDB replica set if it is not
initialized automatically.

The replica set is required for transaction-dependent
features such as the transactional outbox.

Start the cloud backend:

```bash
pnpm dev:cloud
```

Health endpoint:

```text
http://localhost:3001/api/health
```

Start the Inngest development server separately when
testing durable workflows.

### 31.7 Run the Native Desktop Application

From the repository root:

```bash
pnpm dev:desktop
```

Alternatively:

```bash
cd apps/desktop
pnpm tauri dev
```

This starts the Vite development server and opens the native
Tauri desktop window.

Native functionality is available for testing.

### 31.8 Run the Desktop UI Only

```bash
pnpm dev:desktop:ui
```

Open:

```text
http://localhost:1420
```

This is useful for:

- UI development.
- Layout testing.
- Component development.
- Styling.
- Mocked interactions.

Native Tauri commands require the actual Tauri runtime or
development mocks.

### 31.9 Full Application Development

Terminal 1:

```bash
docker compose up -d
```

Terminal 2:

```bash
pnpm dev:cloud
```

Terminal 3:

```bash
pnpm dev:desktop
```

Additional terminal, when needed:

```bash
pnpm dev:web
```

Run an Inngest development process when testing workflow
execution.

The marketing website is optional during desktop development.

### 31.10 Production Builds

Website:

```bash
pnpm build:web
```

Cloud backend:

```bash
pnpm build:cloud
```

Desktop installers:

```bash
pnpm build:desktop
```

Tauri build artifacts are typically generated under the
Rust target directory's release bundle output.

---

## 32. Authentication and Authorization

Authentication is initiated through the desktop application
and processed by the cloud backend.

The static website does not participate in authentication.

### 32.1 Authentication Responsibilities

Desktop:

- Sign-in interface.
- Sign-out interface.
- Authentication state.
- Secure session credential storage.
- Opening supported browser authorization flows.

Cloud:

- Identity verification.
- Session creation and validation.
- OAuth provider callbacks.
- Token exchange.
- Credential revocation.
- Resource authorization.

### 32.2 Desktop Authentication Flow

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","actorBkg":"#27272a","actorBorder":"#52525b","actorTextColor":"#e4e4e7","signalColor":"#a1a1aa","signalTextColor":"#e4e4e7"}}}%%
sequenceDiagram
    participant U as User
    participant D as Concur Desktop
    participant B as System Browser
    participant C as Concur Cloud
    participant P as Identity Provider

    U->>D: Sign in
    D->>D: Generate state and PKCE verifier
    D->>B: Open authorization URL
    B->>C: Begin authorization
    C->>P: Supported OAuth flow
    P-->>C: Authorization callback
    C-->>B: Redirect with one-time handoff code
    B-->>D: Desktop authorization handoff
    D->>C: Exchange code and verifier
    C-->>D: Authorized session credentials
    D->>D: Store credentials securely
    D->>C: Authenticated API requests
```

The exact desktop callback mechanism should be validated
during authentication implementation.

Possible mechanisms include an approved application deep
link or a loopback callback.

Any required browser authorization pages are hosted under
the cloud application's domain.

They are not part of the marketing website.

### 32.3 Authentication Provider

Better Auth handles supported authentication and session
operations.

A desktop-compatible authorization handoff may require
additional implementation around Better Auth.

### 32.4 Assistant Authentication

External assistants use separately scoped integration
credentials.

Assistant identities must be associated with:

- A user or authorized owner.
- An assistant connection.
- An authorized workspace.
- Granted capabilities.
- Credential expiration and revocation state.

### 32.5 Authorization

Every protected operation validates:

- Identity.
- Workspace membership.
- Resource ownership.
- Assigned role.
- Required permission.
- Assistant capability and connection status.

Authentication alone does not authorize resource access.

---

## 33. Security Architecture

### 33.1 User Data Security

- Encrypt network traffic.
- Restrict database access to the cloud.
- Validate all external inputs.
- Isolate workspace data.
- Enforce least privilege.
- Support account and data deletion.
- Redact sensitive information from logs.
- Maintain appropriate data retention policies.

### 33.2 Integration Credential Security

Provider credentials must be:

- Encrypted at rest.
- Scoped to required capabilities.
- Revocable.
- Excluded from frontend bundles.
- Excluded from normal application logs.
- Accessible only through authorized backend operations.

### 33.3 Desktop Security

- Use restrictive Tauri capabilities.
- Apply an appropriate Content Security Policy.
- Store sensitive session credentials securely.
- Avoid insecure local token storage.
- Validate native command inputs.
- Require approval for sensitive filesystem access.
- Restrict arbitrary command execution.
- Validate external navigation and deep links.
- Verify signed updates.

### 33.4 Public Website Security

The static website uses:

- HTTPS.
- Appropriate security headers.
- Safe external links.
- Validated download destinations.
- Public assets only.
- No protected user session.
- No application credentials.
- No database connections.

### 33.5 Cloud Security

- Server-side authentication checks.
- Workspace-level authorization.
- API rate limiting.
- Webhook authentication.
- Replay protection.
- Request size limits.
- Input schema validation.
- Secure environment variables.
- Credential encryption.
- SSRF protection for externally supplied URLs.
- Restricted storage permissions.
- Audit logging for significant actions.

### 33.6 AI-Specific Security

AI-generated content is untrusted input.

Protect against:

- Prompt injection.
- Unauthorized tool execution.
- Context exfiltration.
- Cross-workspace data leakage.
- Circular task delegation.
- Excessive resource usage.
- Unapproved external actions.

Assistants must not be able to bypass authorization rules by
embedding instructions in prompts, messages, or task results.

Sensitive operations require explicit approval according to
user permissions and product policy.

---

## 34. API Architecture

The cloud backend exposes authenticated HTTP APIs for the
desktop application.

### 34.1 Proposed Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health status |
| GET | `/api/users` | Current user information |
| GET | `/api/workspaces` | List workspaces |
| POST | `/api/workspaces` | Create workspace |
| GET | `/api/assistants` | List connected assistants |
| POST | `/api/assistants` | Connect assistant |
| DELETE | `/api/assistants/:id` | Disconnect assistant |
| GET | `/api/conversations` | List conversations |
| POST | `/api/conversations` | Create conversation |
| GET | `/api/conversations/:id/messages` | Retrieve messages |
| POST | `/api/conversations/:id/messages` | Create message |
| GET | `/api/memory` | Retrieve memory |
| POST | `/api/memory` | Create memory |
| GET | `/api/tasks` | List tasks |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:id` | Retrieve task |
| GET | `/api/approvals` | List approvals |
| GET | `/api/notifications` | List notifications |
| GET | `/api/activity` | Retrieve activity |
| POST | `/api/desktop/token` | Desktop authorization exchange |

Additional endpoints are introduced as required by use cases.

### 34.2 Integration Endpoints

```text
/api/mcp
/api/webhooks/openai
/api/webhooks/grok
/api/inngest
/api/auth/*
```

Integration endpoints use authentication mechanisms
appropriate to their protocols.

### 34.3 Response Format

Example successful response:

```json
{
  "data": {
    "id": "task_123",
    "status": "queued"
  },
  "meta": {
    "requestId": "req_456"
  }
}
```

Example error response:

```json
{
  "error": {
    "code": "PERMISSION_DENIED",
    "message": "You do not have permission to perform this action."
  },
  "meta": {
    "requestId": "req_456"
  }
}
```

Responses should not expose sensitive implementation details.

### 34.4 Request Processing

```text
HTTP Request
    |
Authentication
    |
Input Validation
    |
Authorization
    |
Application Use Case
    |
Repository / Infrastructure
    |
HTTP Response
```

MCP and webhook transports may have different response
formats but use the same authorized application logic.

---

## 35. Database Architecture

MongoDB Atlas is the primary persistent application database.

Only the cloud application connects to MongoDB.

### 35.1 Proposed Collections

| Collection | Responsibility |
|---|---|
| `users` | User profiles |
| `sessions` | Authentication sessions, as applicable |
| `accounts` | Authentication provider accounts |
| `verifications` | Authentication verification records |
| `workspaces` | Workspace metadata |
| `workspace_members` | Workspace membership |
| `assistants` | Connected assistant metadata |
| `assistant_credentials` | Encrypted integration credentials |
| `conversations` | Conversation metadata |
| `messages` | Conversation messages |
| `contexts` | Shared context records |
| `memories` | Persistent memory |
| `tasks` | Task lifecycle records |
| `task_results` | Completed task output |
| `approvals` | Approval requests |
| `notifications` | Persistent notifications |
| `activity_events` | User-facing activity history |
| `audit_logs` | Security-sensitive activity records |
| `outbox_events` | Durable integration events |
| `files` | File metadata |
| `webhook_receipts` | Duplicate webhook detection |

Authentication collection details should follow the selected
Better Auth adapter and configuration.

### 35.2 Logical Data Relationships

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%
erDiagram
    USER ||--o{ WORKSPACE_MEMBER : joins
    WORKSPACE ||--o{ WORKSPACE_MEMBER : contains
    WORKSPACE ||--o{ ASSISTANT : connects
    WORKSPACE ||--o{ CONVERSATION : contains
    WORKSPACE ||--o{ MEMORY : stores
    WORKSPACE ||--o{ TASK : contains
    CONVERSATION ||--o{ MESSAGE : contains
    ASSISTANT ||--o{ TASK : receives
    TASK ||--o{ TASK_RESULT : produces
    TASK ||--o{ APPROVAL : requires
    USER ||--o{ NOTIFICATION : receives
```

This diagram illustrates logical application relationships,
not a requirement to use a relational database.

### 35.3 Database Design Rules

- Workspace-scoped application records.
- Explicit ownership fields.
- Validated document schemas.
- Compound indexes for common queries.
- Unique indexes for deduplication.
- Cursor-based pagination for large collections.
- Transactions for operations requiring atomicity.
- Managed backup and recovery.
- Connection reuse where supported by the serverless runtime.

### 35.4 File Storage

Large attachments should be stored in object storage.

MongoDB stores:

- File identifiers.
- Workspace ownership.
- Metadata.
- Storage references.
- Access policies.

File access should use authorized operations and limited-lifetime
signed URLs where appropriate.

---

## 36. Desktop Synchronization and Notifications

### 36.1 Cloud as Source of Truth

The cloud database is authoritative for:

- User accounts.
- Workspaces.
- Conversations.
- Shared memory.
- Tasks.
- Assistant connections.
- Approvals.
- Notifications.

### 36.2 Local Storage

Desktop storage may contain:

- Theme preferences.
- Window dimensions.
- Local interface settings.
- Temporary drafts.
- Approved cached records.
- Secure session credentials.

Sensitive local data should be minimized and appropriately
protected.

### 36.3 Synchronization

TanStack Query manages:

- Data fetching.
- Cache invalidation.
- Refetching.
- Mutation state.
- Reconnection.
- Optional optimistic updates.

Initial synchronization can use ordinary HTTP APIs and
controlled polling.

Persistent real-time delivery can be evaluated later through
managed real-time infrastructure or other supported methods.

### 36.4 Notification Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%
flowchart TD
    E["Application Event"]
    W["Notification Workflow"]
    N["Notifications Module"]
    DB[("Persistent Notifications")]
    API["Cloud Notification API"]
    D["Concur Desktop"]
    A["In-App Notification Center"]
    OS["Native OS Notification"]

    E --> W
    W --> N
    N --> DB
    DB --> API
    API --> D
    D --> A
    D --> OS
```

### 36.5 Application Closed Behavior

When the desktop application is closed:

- Compatible cloud workflows can continue.
- Supported provider integrations remain accessible.
- Task results can be persisted.
- Notifications remain stored in the cloud.

When the application opens again:

- Pending notifications are retrieved.
- Task states are refreshed.
- Updated context becomes available.

Tasks requiring local device access cannot continue unless
an authorized local process remains available.

Native notifications while the application is fully terminated
require an additional supported delivery mechanism.

---

## 37. Deployment Architecture

Concur has three independent distribution targets.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    GH["GitHub Monorepo"]
    CI["GitHub Actions / Deployment Pipelines"]

    GH --> CI

    CI --> WEB["Static Website Build"]
    CI --> CLOUD["Serverless Cloud Build"]
    CI --> DESK["Tauri Native Build"]

    WEB --> VW["Vercel Website Project"]
    CLOUD --> VC["Vercel Cloud Project"]
    DESK --> REL["GitHub Releases / Public Storage"]

    VC <--> DB[("MongoDB Atlas")]
    VC <--> ING["Inngest"]
    VC <--> OBJ["Private Object Storage"]
    VC <--> AI["Compatible AI Providers"]

    VW -->|"Public download link"| REL
    REL --> DEVICE["User Device"]

    DEVICE <--> VC
```

### 37.1 Website Deployment

- Independently deployed from the monorepo.
- Static export.
- Build command: `pnpm build:web`.
- Static output: `apps/web/out`.
- Public CDN hosting.
- No application secrets.
- No operational database dependency.

### 37.2 Cloud Deployment

- Independent serverless project.
- Root application: `apps/cloud`.
- Runtime environment variables configured separately.
- MongoDB Atlas connectivity.
- Inngest endpoint registration.
- Authentication callback configuration.
- MCP endpoint configuration.
- Provider webhook configuration.

### 37.3 Desktop Distribution

Desktop builds are generated through GitHub Actions or
another controlled CI/CD environment.

Release artifacts may include:

- Windows MSI.
- Windows executable installers.
- macOS application bundles and disk images.
- Linux packages.

Windows is the initial target platform.

Other platforms can be introduced after validation.

### 37.4 Automatic Updates

Tauri Updater may be used for desktop updates.

Production releases require:

- Signed update artifacts.
- Trusted update metadata.
- Version management.
- Verified download URLs.
- Appropriate signing and notarization for target platforms.

Updater signing keys must never be embedded in the desktop
application or public website.

### 37.5 Independent Deployment

Marketing updates must not require cloud redeployment.

Cloud fixes must not require desktop redistribution when
the API remains compatible.

Desktop releases must not require changes to the website
architecture.

The public website only needs updated release references
or a compatible public release manifest.

---

## 38. Testing Strategy

### 38.1 Unit Testing

Test:

- Domain rules.
- Task state transitions.
- Memory authorization.
- Permission checks.
- Provider capability validation.
- Context assembly.
- Input schemas.

### 38.2 Integration Testing

Test:

- MongoDB repositories.
- Database transactions.
- Transactional outbox.
- Authentication flows.
- MCP endpoints.
- Webhook authentication.
- Provider adapters.
- Workflow execution.
- Duplicate event handling.

### 38.3 Desktop UI Testing

Test:

- Onboarding.
- Sign-in.
- Navigation.
- Assistant connection.
- Conversations.
- Task management.
- Memory management.
- Notifications.
- Settings.
- Error and loading states.

Use browser-based tests for the React frontend with mocked
native interfaces where necessary.

### 38.4 Native Desktop Testing

Test with the actual Tauri application:

- Secure credential storage.
- Filesystem permissions.
- Native notifications.
- System tray.
- Deep links.
- Window management.
- Installation.
- Updates.

### 38.5 Website Testing

Test:

- Static export generation.
- Navigation.
- Responsive layouts.
- Accessibility.
- Metadata.
- Documentation routes.
- Download links.
- Release manifest handling.
- Absence of protected backend dependencies.

Website tests should not require an application database or
authenticated user session.

### 38.6 Provider Compatibility Testing

Verify:

- Authentication requirements.
- MCP connection.
- Tool discovery.
- Context retrieval.
- Task dispatch.
- Task result handling.
- Supported completion mechanisms.
- Revocation.
- Rate limits.
- Subscription or account eligibility.

### 38.7 Reliability Testing

Test:

- Duplicate requests.
- Duplicate webhooks.
- Failed event publication.
- Provider timeouts.
- Interrupted workflows.
- Database reconnection.
- Desktop closure during task execution.
- Recovery of stale tasks.
- Unconfirmed external dispatches.

---

## 39. Development Roadmap

### Phase 1 — Foundation

- Initialize pnpm monorepo.
- Create `apps/web`.
- Create `apps/desktop`.
- Create `apps/cloud`.
- Configure shared packages.
- Configure TypeScript and linting.
- Configure local MongoDB.
- Establish environment separation.
- Create basic CI pipeline.
- Implement initial desktop design system.

### Phase 2 — Integration Proof of Concept

Before building the complete product:

- OpenAI Dot integration eligibility verified by the project owner.
- Grok Bot integration eligibility verified by the project owner.
- Establish a minimal remote MCP server.
- Test tool discovery.
- Test authenticated context retrieval.
- Test a supported external routine or event trigger.
- Validate task delegation and result retrieval.
- Test operation while the desktop application is closed.
- Document actual provider limitations.

Proceed with full interoperability features only after the
required integration mechanisms are demonstrated.

### Phase 3 — Authentication and Desktop Foundation

- Implement cloud authentication.
- Implement desktop sign-in.
- Implement secure credential storage.
- Create user profiles.
- Create workspaces.
- Implement onboarding.
- Implement assistant connection management.

### Phase 4 — Shared Context and Conversations

- Create conversation storage.
- Implement supported messaging.
- Implement shared context.
- Implement memory CRUD.
- Implement context access permissions.
- Add related desktop interfaces.

### Phase 5 — Task Orchestration

- Implement the task domain.
- Implement Inngest workflows.
- Implement transactional outbox.
- Implement assistant task delegation.
- Implement task results.
- Implement retries and reconciliation.
- Implement approval workflows.

### Phase 6 — Daily User Experience

- Improve onboarding.
- Introduce activity center.
- Implement persistent notifications.
- Implement native desktop notifications.
- Improve accessibility.
- Add keyboard shortcuts.
- Improve error handling.
- Introduce system tray support.
- Refine performance and responsiveness.

### Phase 7 — Public Website and Distribution

- Create marketing content.
- Create feature and integration pages.
- Create documentation.
- Create installation instructions.
- Configure public downloads.
- Configure desktop release pipeline.
- Configure signed desktop updates.
- Deploy static website separately.
- Deploy cloud backend separately.
- Begin Windows alpha distribution.

### Phase 8 — Beta and Product Expansion

- Gather user feedback.
- Improve integration reliability.
- Measure operational costs.
- Improve workspace organization.
- Add supported providers.
- Introduce advanced memory retrieval where justified.
- Expand operating system support.
- Prepare production security reviews.

---

## 40. Minimum Viable Product

The MVP should prioritize proving the core value proposition.

### 40.1 Required Features

- Desktop application.
- User authentication.
- Personal workspace.
- Connect at least two compatible assistants.
- Shared context retrieval.
- Basic persistent memory.
- Cross-assistant task delegation.
- Persistent task results.
- Task status dashboard.
- Basic permission management.
- User approval for sensitive operations.
- Persistent notifications.
- Static landing page.
- Public desktop download.

### 40.2 Excluded From Initial MVP

- Full mobile application.
- Complete browser-based application.
- Organization-wide administration.
- Assistant marketplace.
- Complex visual workflow builder.
- Unrestricted autonomous agents.
- Dedicated vector database.
- Microservices.
- Advanced collaboration features.
- Support for every AI provider.

### 40.3 MVP Success Criteria

- A non-technical user can install Concur.
- A user can create an account from the desktop application.
- A user can connect two genuinely compatible assistants.
- One assistant can access authorized shared context.
- One assistant can delegate a supported task to another.
- Task results remain available after closing the desktop app.
- Users can inspect and revoke assistant permissions.
- Duplicate events do not create unintended duplicate tasks.
- The website operates without an application database.
- The website can be deployed independently from the cloud.
- The desktop and cloud can evolve without coupling their
  release schedules unnecessarily.

---

## 41. Operational Cost Considerations

### 41.1 Cost Categories

- Static website hosting.
- Serverless backend execution.
- Database operations and storage.
- Durable workflow execution.
- Object storage.
- Bandwidth.
- Error monitoring.
- Desktop release distribution.
- Code signing.
- AI provider usage, where applicable.

### 41.2 Separate Cost Boundaries

| Application | Primary Cost Sources |
|---|---|
| Public website | Static hosting and bandwidth |
| Desktop | Build infrastructure, signing, distribution |
| Cloud | Compute, database, workflows, storage, integrations |

The public website should not generate application database
or authentication costs merely from receiving visitors.

### 41.3 Cost Optimization

- Use static hosting for marketing pages.
- Minimize unnecessary requests.
- Cache non-sensitive data appropriately.
- Avoid excessive context forwarding.
- Limit workflow retries.
- Enforce task budgets and quotas.
- Use pagination.
- Avoid redundant database operations.
- Monitor storage growth.
- Apply appropriate retention policies.
- Reconcile tasks efficiently.

### 41.4 Provider Costs

Some integrations may require additional API usage charges
or paid provider capabilities.

Concur must distinguish its own service costs from external
AI subscription and API costs.

### 41.5 Cost Monitoring

Track:

- Cost per active user.
- Cost per completed task.
- Average database operations.
- Workflow executions.
- Context payload sizes.
- Storage usage.
- External provider charges.

---

## 42. Scalability and Architecture Evolution

Concur should begin with a modular monolith instead of
prematurely introducing microservices.

### 42.1 Initial Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    U["User"]
    W["Static Website"]
    D["Desktop Application"]
    C["Serverless Modular Monolith"]
    DB[("MongoDB")]
    WF["Durable Workflows"]

    U --> W
    U --> D
    D --> C
    C --> DB
    C <--> WF
```

### 42.2 Possible Future Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    WEB["Static Website"]
    D["Desktop and Future Clients"]
    G["API Layer"]

    D --> G

    G --> CORE["Core Application"]
    G --> MCP["Dedicated MCP Service"]

    CORE --> MEM["Memory Service"]
    CORE --> TASK["Orchestration Service"]

    TASK --> WORKERS["Dedicated Workers"]
    WORKERS --> PROVIDERS["AI Providers"]

    CORE --> DB[("Core Database")]
    MEM --> SEARCH[("Search Infrastructure")]
    TASK --> TDB[("Task Storage")]
```

Service extraction should happen only when justified by:

- Measured scaling requirements.
- Independent deployment needs.
- Persistent connection requirements.
- Workflow execution constraints.
- Security isolation.
- Team ownership.
- Operational reliability.
- Cost efficiency.

The public website remains independent regardless of backend
architecture evolution.

### 42.3 Hybrid Serverless Evolution

A future backend may combine:

- Serverless HTTP endpoints.
- Durable managed workflows.
- Dedicated long-running workers.
- Persistent MCP connections where required.

The architecture should evolve according to actual workloads
rather than treating serverless as an absolute restriction.

---

## 43. User Experience and Interface Direction

Concur should feel like a consumer productivity application,
not an infrastructure dashboard.

### 43.1 Design Characteristics

- Minimal interface.
- Calm neutral colors.
- Clear typography.
- Accessible contrast.
- Low visual noise.
- Consistent navigation.
- Contextual actions.
- Understandable status indicators.
- Helpful empty states.
- Progressive disclosure of advanced settings.

### 43.2 Main Navigation

```text
Concur
│
├── New Conversation
├── Conversations
├── Assistants
├── Memory
├── Tasks
├── Activity
├── Notifications
└── Settings
```

### 43.3 Example Desktop Layout

```text
┌────────────────────────────────────────────────────┐
│ Concur                              Window Actions │
├──────────────┬─────────────────────────────────────┤
│              │                                     │
│ + New Chat   │           Conversation              │
│              │                                     │
│ Conversations│  User                               │
│ Assistants   │  Research this topic.               │
│ Memory       │                                     │
│ Tasks        │  OpenAI Dot                         │
│ Activity     │  I'll ask Grok for another          │
│              │  perspective.                       │
│              │                                     │
│              │  ┌───────────────────────────────┐  │
│              │  │ Grok Bot                      │  │
│              │  │ Research task · Completed     │  │
│              │  │ View result                   │  │
│              │  └───────────────────────────────┘  │
│              │                                     │
│ Settings     │  [ Message...             ] [Send]  │
└──────────────┴─────────────────────────────────────┘
```

### 43.4 Onboarding Experience

1. Download Concur.
2. Install the desktop application.
3. Create an account or sign in.
4. Select compatible assistants.
5. Follow guided connection instructions.
6. Review requested permissions.
7. Start the first shared conversation or task.

Users should not need to manually configure transport
protocols unless required by a provider.

When manual setup is necessary, Concur should provide
clear, provider-specific instructions.

### 43.5 Daily Usage

Examples:

- Ask one assistant to summarize another assistant's result.
- Continue a project using previously saved context.
- Compare recommendations from multiple assistants.
- Delegate research and review the completed task later.
- Save useful information into workspace memory.
- Revoke an assistant's access when it is no longer needed.

### 43.6 Accessibility

- Keyboard navigation.
- Visible focus indicators.
- Screen reader support.
- Accessible dialogs.
- Readable typography.
- Reduced-motion support.
- Light and dark appearances.
- Clear status text rather than color-only indicators.

---

## 44. Risks and Limitations

| Risk | Mitigation |
|---|---|
| Provider integration restrictions | Validate eligibility before implementation |
| Consumer subscription limitations | Clearly distinguish subscriptions from APIs |
| Provider API changes | Isolate provider-specific adapters |
| Incomplete MCP support | Capability detection and fallback workflows |
| Serverless execution limits | Durable asynchronous processing |
| Cold starts | Monitor latency and optimize initialization |
| High integration costs | Quotas, budgets, and usage monitoring |
| Context leakage | Scoped access and workspace isolation |
| Prompt injection | Treat AI output as untrusted input |
| Duplicate task execution | Idempotency and reconciliation |
| Infinite assistant delegation | Depth, duration, and concurrency limits |
| Database growth | Retention, pagination, and indexing |
| Desktop offline state | Controlled caching and reconnection |
| Native notification limitations | Persistent cloud notification history |
| Vendor lock-in | Infrastructure interfaces and modular adapters |
| Complex user onboarding | Guided setup and capability explanations |
| Unsupported persistent connections | Managed transport or dedicated services |

### 44.1 Critical Product Validation

The greatest initial risk is not the desktop framework or
the database.

It is whether the intended AI assistants can communicate
through officially supported integration mechanisms while
meeting the desired user experience.

A working proof of concept involving two assistants should
precede substantial investment in advanced product features.

---

## 45. Technical References

### Desktop

- Tauri: https://v2.tauri.app/
- Tauri prerequisites: https://v2.tauri.app/start/prerequisites/
- Tauri Vite integration: https://v2.tauri.app/start/frontend/vite/
- Tauri development: https://v2.tauri.app/develop/
- Tauri updater: https://v2.tauri.app/plugin/updater/
- Vite: https://vite.dev/
- React: https://react.dev/
- Rust: https://www.rust-lang.org/

### Frontend and Website

- Next.js: https://nextjs.org/docs
- Next.js static exports: https://nextjs.org/docs/app/guides/static-exports
- Tailwind CSS: https://tailwindcss.com/
- shadcn/ui: https://ui.shadcn.com/
- TanStack Router: https://tanstack.com/router
- TanStack Query: https://tanstack.com/query
- Zustand: https://zustand.docs.pmnd.rs/

### Backend and Infrastructure

- MongoDB: https://www.mongodb.com/docs/
- MongoDB Atlas: https://www.mongodb.com/atlas
- Better Auth: https://www.better-auth.com/
- Inngest: https://www.inngest.com/docs
- Vercel: https://vercel.com/docs
- Zod: https://zod.dev/
- Sentry: https://docs.sentry.io/

### Interoperability

- Model Context Protocol: https://modelcontextprotocol.io/
- MCP TypeScript SDK: https://github.com/modelcontextprotocol/typescript-sdk
- OpenAI Developers: https://developers.openai.com/
- OpenAI MCP Events: https://developers.openai.com/plugins/build/mcp-events
- Grok documentation: https://docs.grok.com/
- Grok Bot MCP: https://docs.grok.com/grok-bot/mcp
- Grok Bot routine triggers: https://docs.grok.com/grok-bot/routine-triggers

### Development

- pnpm: https://pnpm.io/
- Turborepo: https://turborepo.com/
- GitHub Actions: https://docs.github.com/actions
- Docker: https://docs.docker.com/
- Vitest: https://vitest.dev/
- Playwright: https://playwright.dev/

Provider documentation, supported features, and deployment
requirements should be reviewed during implementation.

---

## 46. Architecture Summary

Concur is a desktop-first AI interoperability platform that
centralizes shared context, memory, tasks, and communication
between compatible AI assistants.

The architecture separates product presentation, desktop
interaction, and cloud responsibilities.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%
flowchart TD
    U["User"]

    subgraph WEB["Public Marketing"]
        W["Next.js Static Website"]
        DL["Desktop Download"]
        W --> DL
    end

    subgraph DESKTOP["Primary Application"]
        D["Concur Desktop"]
        UI["React + Vite"]
        T["Tauri + Rust"]

        D --- UI
        D --- T
    end

    subgraph CLOUD["Serverless Modular Monolith"]
        C["Concur Cloud"]
        A["Authentication"]
        M["Shared Memory"]
        O["Orchestration"]
        MCP["MCP and Integrations"]
        N["Notifications"]

        C --- A
        C --- M
        C --- O
        C --- MCP
        C --- N
    end

    subgraph INFRA["Managed Infrastructure"]
        DB[("MongoDB Atlas")]
        WF["Inngest"]
        S3[("Object Storage")]
    end

    subgraph AI["Compatible AI Assistants"]
        OA["OpenAI Dot"]
        G["Grok Bot"]
        OB["Open Bot"]
        OT["Other Assistants"]
    end

    U --> W
    DL -. "Install" .-> D

    U --> D
    D <--> C

    C <--> DB
    C <--> WF
    C <--> S3

    MCP <--> OA
    MCP <--> G
    MCP <--> OB
    MCP <--> OT
```

### Final Technology Stack

| Layer | Technology |
|---|---|
| Public website | Next.js static export |
| Desktop framework | Tauri v2 |
| Desktop frontend | React + Vite |
| Native functionality | Rust |
| Language | TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Desktop routing | TanStack Router |
| Server state | TanStack Query |
| Client state | Zustand |
| Cloud backend | Next.js Route Handlers |
| Backend architecture | Serverless Modular Monolith |
| Authentication | Better Auth |
| Database | MongoDB Atlas |
| AI interoperability | MCP + supported provider integrations |
| Background workflows | Inngest |
| Object storage | S3-compatible storage |
| Repository | pnpm monorepo |
| Cloud hosting | Vercel |
| Website hosting | Vercel static hosting |
| Desktop distribution | GitHub Actions + public releases |

### Final Architectural Rules

1. The public website is exclusively a static public-facing
   marketing and distribution application.

2. The desktop application is the primary user-facing product.

3. The cloud application owns all backend business logic.

4. Only the cloud application accesses the primary database.

5. Authentication UX belongs to the desktop application,
   with authentication processing and necessary authorization
   callbacks handled by the cloud.

6. MCP, provider integrations, orchestration, notifications,
   and durable workflows belong to the cloud application.

7. The three applications are independently deployable.

8. Shared packages contain reusable contracts, components,
   and utilities without violating application boundaries.

9. Assistant integrations use supported and authorized
   provider capabilities.

10. Concur remains accessible to non-technical users.

11. Context and permissions remain under user control.

12. Architecture complexity evolves according to demonstrated
    product requirements.

---

> Concur is not another AI assistant.
>
> It is the shared workspace and coordination layer that
> allows compatible AI assistants to work together.
