# Concur — Product Concept & Technical Architecture

> Multiple AI assistants. One shared understanding of you.

---

# 1. Overview

Concur is a desktop-first, cloud-connected personal AI workspace designed to connect independently developed AI assistants, allowing them to communicate, share context, delegate responsibilities, and collaborate toward common user-defined goals.

Instead of developing another AI assistant or requiring users to pay for additional LLM inference services, Concur introduces a Bring Your Own Agent (BYOA) approach, where users connect the AI assistants and subscriptions they already have through supported provider integrations.

Concur acts as a centralized communication, context management, and orchestration layer, while connected AI assistants perform reasoning and task execution using their respective infrastructures.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    USER["User"]

    CONCUR["Concur<br/>Unified Personal AI Workspace"]

    DOT["OpenAI Dot"]
    GROK["Grok Bot"]
    OPENBOT["Open Bot"]
    OTHER["Other Compatible Bots"]

    USER <--> CONCUR

    CONCUR <--> DOT
    CONCUR <--> GROK
    CONCUR <--> OPENBOT
    CONCUR <--> OTHER

    style CONCUR fill:#18181b,color:#e4e4e7,stroke:#71717a
```

Concur aims to make cross-platform AI collaboration accessible to everyday users, regardless of their technical background.

The ecosystem consists of three logical components:

- **Concur Website:** Public-facing product website, downloads, documentation, and authentication.
- **Concur Desktop:** Native desktop application for everyday assistant interaction.
- **Concur Cloud:** Centralized serverless infrastructure for memory, communication, and orchestration.

Concur Website and Concur Cloud coexist within a single Next.js application, while Concur Desktop is independently packaged using Tauri.

---

# 2. Problem Statement

As AI assistants become increasingly capable and autonomous, users may subscribe to multiple AI services for different purposes.

However, these assistants typically operate within isolated ecosystems, resulting in fragmented experiences.

## 2.1 Context Fragmentation

Each AI assistant maintains its own understanding of the user, including preferences, goals, projects, and conversation history.

Users repeatedly provide similar information when switching between AI platforms.

## 2.2 Subscription Underutilization

Users may pay for multiple AI subscriptions without fully utilizing each assistant's capabilities.

These subscriptions operate independently rather than complementing one another.

## 2.3 Assistant Isolation

AI assistants from different providers cannot necessarily communicate, delegate tasks, exchange findings, or build upon each other's work through a common interface.

## 2.4 Vendor Lock-in

User knowledge, preferences, and historical context can become dependent on a particular AI provider.

Moving to another provider may result in the loss of accumulated context and personalization.

## 2.5 Fragmented User Experience

Users must navigate between multiple applications, interfaces, and conversation histories to accomplish related tasks.

This creates unnecessary friction, particularly for non-technical users who simply want their AI assistants to help accomplish everyday activities.

---

# 3. Proposed Solution

Concur addresses these problems by providing a centralized workspace where connected AI assistants can:

- Access authorized shared context.
- Communicate with other assistants.
- Delegate tasks and responsibilities.
- Collaborate toward shared goals.
- Exchange findings and generated artifacts.
- Maintain project continuity.
- Remember user preferences.
- Request human approval.
- Report task progress and completion.
- Provide independent second opinions.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart LR
    subgraph BEFORE["Traditional AI Experience"]
        U1["User"]
        A1["Assistant A"]
        A2["Assistant B"]
        A3["Assistant C"]

        U1 <--> A1
        U1 <--> A2
        U1 <--> A3
    end

    subgraph AFTER["Concur Experience"]
        U2["User"]
        C["Concur"]
        B1["Assistant A"]
        B2["Assistant B"]
        B3["Assistant C"]

        U2 <--> C
        C <--> B1
        C <--> B2
        C <--> B3
    end

    style C fill:#18181b,color:#e4e4e7,stroke:#71717a
```

Concur does not aim to replace existing AI assistants.

Instead, it provides the infrastructure necessary for compatible assistants to work together.

---

# 4. Product Positioning

| Category | Description |
|---|---|
| Product Name | Concur |
| Product Category | Unified Personal AI Workspace |
| Application Type | Desktop-first, cloud-connected application |
| Business Model | Bring Your Own Agent (BYOA) |
| Primary Audience | Individuals using AI assistants for everyday activities |
| Core Value Proposition | Centralized context and cross-platform AI collaboration |
| Primary Differentiator | Portable, user-controlled shared memory |
| Desktop Framework | Tauri 2 |
| Desktop Frontend | React + Vite + TypeScript |
| Public Website | Next.js + React |
| Cloud Backend | Next.js Route Handlers |
| Backend Deployment | Serverless |
| Backend Architecture | Modular Monolith |
| Repository Architecture | Monorepo |
| Communication | MCP and provider-supported events |

## 4.1 Mission

Make AI collaboration accessible, seamless, and useful in everyday life.

## 4.2 Vision

Become a provider-independent personal AI workspace where users can manage their AI assistants, preserve their context, and accomplish tasks collaboratively regardless of which AI providers they use.

## 4.3 Product Principles

- Consumer-first design.
- Minimal technical configuration.
- Desktop-first experience.
- Vendor-independent context.
- User-controlled data sharing.
- Transparent AI collaboration.
- Human oversight.
- Modular and extensible integrations.
- Responsible autonomous execution.
- Privacy by default.

## 4.4 Product Philosophy

Concur should not feel like a developer tool, automation builder, or enterprise orchestration dashboard.

It should feel like a personal workspace where multiple AI assistants already know the user and work together.

Users should not need to understand MCP, webhooks, event subscriptions, task routing, or durable execution.

These technical concepts should remain behind the application's interface.

---

# 5. Target Market

Concur is not exclusively designed for developers.

The platform targets individuals who use AI assistants for personal, academic, and professional activities.

| Target Audience | Potential Use Cases |
|---|---|
| Students | Learning, research, study schedules, assignments |
| Working Professionals | Daily planning, meetings, productivity |
| Freelancers | Client management, research, deliverables |
| Entrepreneurs | Business planning, analysis, operations |
| Families | Household organization, appointments, reminders |
| Developers | Software development, code review, technical research |
| AI Enthusiasts | Maximizing multiple AI subscriptions |
| General Consumers | Shopping, travel planning, personal organization |

The initial target market consists of individuals who already use or subscribe to multiple compatible AI assistants.

---

# 6. Core Product Experiences

Concur's consumer experience revolves around three fundamental capabilities.

## 6.1 Talk

Communicate with connected assistants through a unified conversation interface.

Users may interact with one assistant, multiple assistants, or allow Concur to select an appropriate assistant.

## 6.2 Remember

Maintain a shared, portable, user-controlled memory containing relevant personal knowledge, preferences, goals, and historical context.

## 6.3 Collaborate

Allow connected assistants to communicate, divide responsibilities, exchange findings, and accomplish tasks collaboratively.

---

# 7. Core Product Features

## 7.1 Unified Conversations

Users can communicate with connected AI assistants through a centralized interface, subject to each provider's supported communication capabilities.

### Conversation Modes

| Mode | Description |
|---|---|
| Individual | Communicate with a specific assistant |
| Automatic | Concur selects a suitable assistant |
| Collaborative | Multiple assistants participate in a task |
| Second Opinion | Another assistant independently evaluates an existing response |

Assistant responses may be asynchronous rather than conventional real-time token streams, depending on provider capabilities.

## 7.2 Connected Assistants

Users can connect, configure, monitor, and disconnect AI assistants.

Each assistant has a configurable profile containing:

- Display name
- Provider
- Connection status
- Capabilities
- Responsibilities
- Authorized context
- Execution permissions
- Communication methods
- Usage restrictions
- Connection health

## 7.3 Shared Memory

A centralized context repository that allows authorized assistants to retrieve and contribute relevant user knowledge.

Shared memory must remain:

- Editable
- Exportable
- Versioned
- Portable
- Discoverable
- Permission-controlled
- User-owned

## 7.4 Assistant Collaboration

Connected assistants can:

- Exchange messages.
- Delegate tasks.
- Request information.
- Share findings.
- Return completed work.
- Request clarification.
- Evaluate another assistant's output.

## 7.5 Task Management

Users can monitor:

- Pending tasks
- Active tasks
- Completed tasks
- Failed tasks
- Scheduled tasks
- Assigned assistants
- Task dependencies
- Task results
- Pending approvals

## 7.6 Activity Center

A transparent history of assistant activities, including:

- Messages exchanged.
- Context accessed.
- Context updated.
- Tasks delegated.
- Tasks completed.
- Execution failures.
- Approval requests.
- Provider connection changes.

## 7.7 Human Approvals

Users can authorize sensitive or consequential actions before execution.

Concur must respect both its own permissions and the connected provider's approval requirements.

## 7.8 Notifications

Users receive updates when:

- Tasks are completed.
- Assistants require clarification.
- Approval is required.
- Tasks fail.
- Scheduled workflows finish.
- Connected assistants encounter problems.

Native desktop notifications can be delivered while the application is running, including in the system tray.

When the application is fully closed, notifications remain available in the cloud and can be retrieved during the next session.

Additional notification channels may be introduced later.

---

# 8. Consumer Experience

## 8.1 Desktop Navigation

```text
Concur
├── Home
├── Chat
├── Tasks
├── Memory
├── Assistants
├── Activity
└── Settings
```

## 8.2 Consumer-Friendly Terminology

| Technical Terminology | Consumer-Facing Terminology |
|---|---|
| Agents | Assistants |
| Context Repository | Memory |
| Orchestration | Collaboration |
| Event Dispatcher | Background Activity |
| Execution Pipeline | Tasks |
| Provider Adapter | Connection |
| MCP Configuration | Connect Assistant |
| Permission Scopes | Sharing Preferences |

## 8.3 User Journey

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    A["Discover Concur Website"]
    B["Learn About Concur"]
    C["Download Desktop Application"]
    D["Install and Launch"]
    E["Create Account or Sign In"]
    F["Connect AI Assistants"]
    G["Configure Sharing Preferences"]
    H["Optionally Add Personal Context"]
    I["Start Using Concur"]

    A --> B --> C --> D --> E --> F --> G --> H --> I
```

Where providers require manual connector or routine configuration, Concur should provide guided onboarding.

Users should not be required to understand API keys, JSON payloads, MCP endpoints, or webhook configuration unless unavoidable due to provider restrictions.

## 8.4 Everyday Use Cases

### Daily Planning

One assistant retrieves the user's schedule while another researches and prepares relevant information for the day.

### Shopping

Multiple assistants independently research products, compare findings, and provide a consolidated recommendation.

### Travel Planning

One assistant researches destinations while another prepares an itinerary and organizes travel requirements.

### Learning

One assistant teaches a topic while another prepares exercises and reviews the user's understanding.

### Career Development

Assistants collaborate on job research, application preparation, and interview practice.

### Personal Organization

Assistants help organize reminders, appointments, household responsibilities, and personal goals.

---

# 9. Concur Website

Concur Website is the public-facing application responsible for introducing the product, explaining its value proposition, and distributing the desktop application.

The website is built using Next.js, React, TypeScript, Tailwind CSS, and Shadcn UI.

It shares the same Next.js application and Vercel deployment as Concur Cloud.

## 9.1 Website Responsibilities

- Product introduction.
- Feature demonstrations.
- Supported assistant integrations.
- Desktop application downloads.
- Pricing and subscription information.
- Documentation.
- Release history.
- Frequently asked questions.
- Account registration and authentication.
- Privacy policy.
- Terms and conditions.
- Desktop authentication callbacks.

## 9.2 Website Navigation

```text
Concur Website
├── Home
├── Features
├── Integrations
├── Pricing
├── Download
├── Documentation
├── Changelog
├── Sign In
├── Sign Up
├── Privacy Policy
└── Terms and Conditions
```

## 9.3 Landing Page Structure

```text
Landing Page
├── Navigation
├── Hero Section
│   ├── Value Proposition
│   ├── Primary Download CTA
│   └── Desktop Application Preview
├── Supported Assistants
├── Problem Statement
├── How Concur Works
├── Core Features
│   ├── Unified Conversations
│   ├── Shared Memory
│   └── Assistant Collaboration
├── Everyday Use Cases
├── Privacy and Security
├── Pricing
├── Frequently Asked Questions
├── Final Download CTA
└── Footer
```

## 9.4 Suggested Hero Messaging

### Headline

Good things happen when your AIs work together.

### Supporting Description

Connect your favorite AI assistants, share context effortlessly, and get more out of the AI you already pay for.

### Primary Call to Action

Download Concur

### Secondary Call to Action

See How It Works

## 9.5 Website Rendering Strategy

Public marketing pages should be prerendered or statically generated where possible.

Dynamic server-side functionality should be reserved for:

- Authentication.
- Account management.
- Release metadata retrieval.
- Download information requiring server-side validation.
- Other personalized or request-dependent functionality.

## 9.6 SEO Requirements

- Page-specific metadata.
- Open Graph metadata.
- Social media previews.
- Canonical URLs.
- Sitemap.
- Robots configuration.
- Semantic HTML.
- Accessible content.
- Optimized images and assets.
- Responsive layouts.
- Performance monitoring.

## 9.7 Download Page

The download page should display:

- Current stable application version.
- Supported operating systems.
- Available system architectures.
- Installer type.
- Release date.
- System requirements.
- Release notes.
- Download controls.

Operating system detection may be used to recommend an appropriate installer, but users must retain the ability to manually select a supported platform.

Unavailable or unreleased platforms should not be presented as downloadable.

---

# 10. Architectural Approach

Concur adopts a desktop-first, serverless modular monolith architecture organized within a monorepo.

The architecture consists of two independently deployable applications:

1. `apps/desktop`
2. `apps/web`

## 10.1 Concur Desktop

A native desktop application built using Tauri, React, Vite, and TypeScript.

Responsible for:

- Desktop user interface.
- Local application state.
- Native operating system integration.
- Local caching.
- Secure session storage.
- User interaction.
- File selection.
- Desktop notifications.
- Window management.
- Global shortcuts.

## 10.2 Concur Web

A Next.js application containing two logical architectural layers.

### Public Website

- Marketing pages.
- Product introduction.
- Documentation.
- Downloads.
- Authentication pages.

### Cloud Backend

- Authentication.
- User management.
- Assistant management.
- Shared memory.
- Conversations.
- Task management.
- Assistant orchestration.
- MCP gateway.
- Webhook processing.
- Event dispatching.
- Durable workflows.
- Permissions.
- Audit logging.

## 10.3 Connected Assistants

External AI assistants execute their assigned responsibilities using their respective provider-managed environments.

Concur coordinates their activities without necessarily performing AI inference itself.

## 10.4 Architecture Definitions

| Concept | Responsibility |
|---|---|
| Monorepo | Overall repository organization |
| Modular Monolith | Cloud backend business logic organization |
| Serverless | Cloud backend deployment strategy |
| Tauri | Native desktop application framework |
| Next.js | Public website and serverless backend framework |
| Vite | Desktop frontend development and bundling |
| Event-Driven Architecture | Asynchronous communication and coordination |
| BYOA | Connected assistant integration model |

The desktop client and Next.js application have separate deployment lifecycles while remaining within a unified repository.

---

# 11. High-Level System Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart TD
    USER["User"]

    subgraph DESKTOP["Concur Desktop — Tauri"]
        UI["React + Vite UI"]
        RUST["Tauri Rust Core"]
        CACHE[("Local Cache")]
        NATIVE["Native Desktop Features"]

        UI <--> RUST
        RUST <--> CACHE
        RUST --> NATIVE
    end

    subgraph WEB["Concur Web — Next.js / Vercel"]
        subgraph WEBSITE["Public Website"]
            LANDING["Landing Page"]
            DOWNLOAD["Download Page"]
            DOCS["Documentation"]
            AUTH_UI["Authentication Pages"]
        end

        subgraph CLOUD["Serverless Cloud Backend"]
            API["API Route Handlers"]
            AUTH["Authentication"]
            MCP["Remote MCP Gateway"]
            WEBHOOK["Webhook Handlers"]

            subgraph CORE["Modular Monolith"]
                ASSISTANTS["Assistant Management"]
                CHAT["Conversations"]
                MEMORY["Shared Memory"]
                TASKS["Task Management"]
                ORCH["Orchestration"]
                APPROVALS["Approvals"]
                NOTIFY["Notifications"]
                ACTIVITY["Activity"]
            end

            PROVIDERS["Provider Integration Adapters"]
        end
    end

    subgraph INFRA["Managed Infrastructure"]
        DB[("MongoDB Atlas")]
        WORKFLOWS["Inngest"]
        STORAGE["Object Storage"]
        RELEASES["Desktop Release Storage"]
    end

    subgraph EXTERNAL["Connected AI Assistants"]
        DOT["OpenAI Dot"]
        GROK["Grok Bot"]
        OPENBOT["Open Bot"]
        OTHER["Other Compatible Bots"]
    end

    USER --> LANDING
    USER <--> UI

    DOWNLOAD --> RELEASES
    RELEASES -->|Installer Download| USER

    UI <-->|Authenticated HTTPS| API
    AUTH_UI --> AUTH

    API --> AUTH
    API --> CORE

    MCP --> CORE
    WEBHOOK --> CORE

    CORE <--> DB
    CORE <--> WORKFLOWS
    CORE <--> STORAGE

    CORE <--> PROVIDERS
    WORKFLOWS --> PROVIDERS

    PROVIDERS --> DOT
    PROVIDERS --> GROK
    PROVIDERS --> OPENBOT
    PROVIDERS --> OTHER

    DOT --> MCP
    GROK --> MCP
    OPENBOT --> MCP
    OTHER --> MCP
```

Provider-specific communication paths depend on the actual capabilities and permissions of each integration.

Open Bot and other assistants remain extensibility targets until their compatibility is validated.

---

# 12. Technology Stack

## 12.1 Desktop Application

| Technology | Responsibility |
|---|---|
| Tauri 2 | Native desktop application framework |
| Rust | Native commands and operating system integration |
| React | User interface |
| Vite | Frontend development and bundling |
| TypeScript | Application development |
| TanStack Router | Client-side routing |
| TanStack Query | Server-state management |
| Zustand | Local application state |
| Tailwind CSS | Styling |
| Shadcn UI | UI components |
| React Hook Form | Form management |
| Zod | Schema validation |
| Lucide React | Icons |
| SQLite | Optional local persistent cache |
| Tauri Stronghold or OS credential storage | Secure local secrets and session storage |

## 12.2 Public Website

| Technology | Responsibility |
|---|---|
| Next.js | Public website framework |
| React | User interface |
| TypeScript | Application development |
| Next.js App Router | Page routing and layouts |
| Tailwind CSS | Styling |
| Shadcn UI | UI components |
| Lucide React | Icons |
| Next.js Metadata API | SEO and social sharing |
| MDX | Optional documentation and changelog content |
| Vercel | Website hosting and content delivery |

## 12.3 Cloud Backend

| Technology | Responsibility |
|---|---|
| Next.js Route Handlers | Serverless HTTP API |
| TypeScript | Backend development |
| MongoDB Atlas | Centralized application database |
| MongoDB Node.js Driver | Database access |
| Better Auth | User authentication |
| TypeScript MCP SDK | Remote MCP server |
| Inngest | Durable workflows and asynchronous execution |
| Zod | Request and event validation |
| S3-compatible Object Storage | File and artifact storage |
| Pino | Structured logging |
| Sentry | Error monitoring |
| Vercel | Serverless application hosting |

## 12.4 Development and Distribution

| Technology | Responsibility |
|---|---|
| pnpm | Package management |
| pnpm Workspaces | Monorepo organization |
| Turborepo | Optional monorepo task orchestration |
| Docker Compose | Local infrastructure |
| GitHub Actions | CI/CD and desktop releases |
| GitHub Releases or Object Storage | Desktop installer distribution |
| Vitest | TypeScript unit testing |
| Playwright | Web and frontend end-to-end testing |
| Cargo Test | Rust testing |
| Tauri Updater | Signed desktop application updates |

## 12.5 Optional Future Infrastructure

The following components should only be introduced when justified:

- Redis.
- Managed real-time messaging.
- Semantic vector search.
- Dedicated background workers.
- Persistent backend services.
- Independent marketing website deployment.
- Native mobile companion application.

---

# 13. Why Vite for Desktop and Next.js for Web

Concur uses different frontend technologies because the desktop application and public website have different architectural requirements.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart TD
    subgraph DESKTOP["Desktop Application"]
        REACT["React + TypeScript"]
        VITE["Vite Build"]
        ASSETS["Static Assets<br/>dist/"]
        TAURI["Tauri WebView"]

        REACT --> VITE --> ASSETS --> TAURI
    end

    subgraph WEB["Web Application"]
        NEXT["Next.js"]

        MARKETING["Prerendered Public Pages"]
        DYNAMIC["Dynamic Authentication"]
        API["Serverless API Routes"]

        NEXT --> MARKETING
        NEXT --> DYNAMIC
        NEXT --> API
    end

    TAURI <-->|HTTPS| API
```

## 13.1 Desktop Technology Rationale

Vite produces static frontend assets suitable for Tauri's native WebView.

Next.js could be used inside Tauri through static exports. However, several of its server-dependent capabilities would become unavailable.

| Feature | React + Vite | Next.js Static Export |
|---|---|---|
| Client-side rendering | Supported | Supported |
| Shadcn UI | Supported | Supported |
| Tailwind CSS | Supported | Supported |
| Server-side rendering | Not built in | Not available |
| Server Actions | Not built in | Not available |
| Dynamic server routes | Not built in | Not available |
| Client-side navigation | Flexible | Static export constraints |
| Desktop integration | Straightforward | Additional configuration |

## 13.2 Website Technology Rationale

Next.js provides capabilities that are valuable for a public website:

- Static generation.
- Server-side rendering when necessary.
- Search engine optimization.
- Metadata and social sharing.
- File-based routing.
- Route groups.
- Authentication pages.
- Serverless API endpoints.

## 13.3 Architecture Decision

Use React + Vite for the desktop application.

Use Next.js for the public website and centralized cloud backend.

Avoid running a separate Next.js server inside the packaged desktop application.

---

# 14. Desktop Application Architecture

Tauri separates the application's web-based frontend from its privileged native core.

React manages the user interface while Rust manages native operating system functionality.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart TD
    subgraph FRONTEND["WebView Frontend"]
        UI["React UI"]
        ROUTER["TanStack Router"]
        STATE["Zustand"]
        QUERY["TanStack Query"]
        CLIENT["Cloud API Client"]
    end

    subgraph NATIVE["Tauri Rust Core"]
        IPC["Native Commands"]
        TRAY["System Tray"]
        SHORTCUTS["Global Shortcuts"]
        FILES["Authorized File Access"]
        SESSION["Secure Session Storage"]
        NOTIFY["Native Notifications"]
        CACHE["Local Cache"]
        UPDATER["Application Updater"]
    end

    CLOUD["Concur Cloud"]

    UI --> ROUTER
    UI --> STATE
    UI --> QUERY
    QUERY --> CLIENT

    CLIENT <-->|Authenticated HTTPS| CLOUD

    UI <-->|Tauri IPC| IPC

    IPC --> TRAY
    IPC --> SHORTCUTS
    IPC --> FILES
    IPC --> SESSION
    IPC --> NOTIFY
    IPC --> CACHE
    IPC --> UPDATER
```

Cloud communication may be mediated through an appropriately restricted native API client when necessary to protect session credentials.

## 14.1 Native Desktop Features

### System Tray

Keep Concur accessible without requiring the main application window to remain visible.

### Global Shortcuts

Allow users to quickly access Concur from anywhere on their desktop.

Shortcuts must be configurable to avoid conflicts with other applications.

### Quick Access Window

A lightweight optional window for:

- Asking assistants a question.
- Creating a task.
- Searching shared memory.
- Checking notifications.

### Native Notifications

Display system-level notifications for task completion, approval requests, and important assistant activity while the application is running.

### Local File Integration

Allow users to select documents and explicitly authorize their upload or sharing with connected assistants.

### Startup Behavior

Allow users to optionally launch Concur when their computer starts.

### Automatic Updates

Distribute signed desktop releases through an authorized update mechanism.

## 14.2 Platform Support Strategy

Initial development should prioritize Windows.

Additional platform support:

1. Windows
2. macOS
3. Linux

Each platform requires appropriate packaging, native integration testing, and distribution configuration.

---

# 15. Cloud-First Architecture with Local Caching

Concur is cloud-first rather than entirely local-first.

The centralized database remains the authoritative source for shared memory, collaboration, task execution state, and provider integrations.

The desktop stores selected information locally to improve responsiveness and provide limited offline functionality.

| Responsibility | Desktop | Cloud |
|---|---:|---:|
| User interface | Yes | No |
| Native operating system integration | Yes | No |
| Global shortcuts | Yes | No |
| Native preferences | Yes | No |
| Cached conversations | Yes | Yes |
| Offline request queue | Optional | No |
| User authentication | Client | Authority |
| Shared memory | Authorized cache | Authority |
| Assistant communication | Client | Authority |
| Task orchestration | No | Yes |
| MCP gateway | No | Yes |
| Webhook processing | No | Yes |
| Provider credentials | No | Yes |
| Durable workflow recovery | No | Yes |

## 15.1 Application Availability

Users do not need to keep their computer powered on for cloud-connected assistants to continue collaborating.

Tasks requiring direct access to local files or native operating system functionality require an available and authorized local process.

## 15.2 Offline Mode

Optional offline functionality may include:

- Viewing cached conversations.
- Viewing cached tasks.
- Accessing locally cached memories where authorized.
- Drafting messages.
- Editing local preferences.
- Queuing requests for later synchronization.

Offline requests must be validated again by the cloud before execution.

---

# 16. Next.js Web and Cloud Architecture

The public website and cloud backend are organized within the same Next.js application.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart TD
    VISITOR["Website Visitor"]
    DESKTOP["Concur Desktop"]
    AGENTS["Connected Assistants"]

    subgraph NEXT["Next.js Application"]
        MARKETING["Marketing Route Group"]
        AUTH["Authentication Route Group"]
        DOCS["Documentation Route Group"]

        API["Application API"]
        MCP["MCP Gateway"]
        WEBHOOKS["Webhook Handlers"]

        SERVICES["Modular Monolith Services"]
    end

    RELEASES["Release Storage"]
    DB[("MongoDB")]
    WORKFLOWS["Inngest"]

    VISITOR --> MARKETING
    VISITOR --> DOCS
    VISITOR --> AUTH

    MARKETING --> RELEASES

    DESKTOP <--> API

    AGENTS <--> MCP
    AGENTS --> WEBHOOKS

    AUTH --> SERVICES
    API --> SERVICES
    MCP --> SERVICES
    WEBHOOKS --> SERVICES

    SERVICES <--> DB
    SERVICES <--> WORKFLOWS
```

## 16.1 Route Groups

The Next.js App Router should separate:

- `(marketing)` — Public product pages.
- `(auth)` — Registration, sign-in, and desktop authorization.
- `(resources)` — Documentation and release history.
- `api` — Server-side application interfaces.

Route groups provide organizational separation without necessarily changing the public URL structure.

## 16.2 Deployment Strategy

The public website and cloud backend initially share one Vercel project.

The website may be extracted into an independently deployable application later if justified by:

- Independent release requirements.
- Separate development teams.
- Traffic isolation.
- Different infrastructure requirements.
- Measured operational limitations.

---

# 17. Modular Monolith Architecture

The cloud backend consists of independently organized business modules within a single Next.js application.

## 17.1 Architectural Layers

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    CLIENTS["Desktop and Web Clients"]

    INTERFACE["Interface Layer<br/>HTTP API, MCP, Webhooks"]

    APPLICATION["Application Layer<br/>Services and Use Cases"]

    DOMAIN["Domain Layer<br/>Business Rules and Entities"]

    CONTRACTS["Repository and Provider Interfaces"]

    INFRA["Infrastructure Layer<br/>MongoDB, Events, Storage, Integrations"]

    CLIENTS --> INTERFACE
    INTERFACE --> APPLICATION

    APPLICATION --> DOMAIN
    APPLICATION --> CONTRACTS

    INFRA -. Implements .-> CONTRACTS
```

## 17.2 Business Modules

| Module | Responsibility |
|---|---|
| Auth | Authentication and account access |
| Users | User profiles and preferences |
| Workspaces | Personal and project workspaces |
| Assistants | AI assistant connections and capabilities |
| Conversations | Messages and conversation history |
| Memory | Shared context management |
| Tasks | Task lifecycle and dependency management |
| Orchestration | Assistant routing and coordination |
| Approvals | Human authorization workflows |
| Notifications | User notifications |
| Activity | Audit and execution history |

## 17.3 Module Communication

Modules communicate through explicit service interfaces or application events.

A module must not directly modify another module's database records.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart LR
    CHAT["Conversations"]
    ORCH["Orchestration"]
    TASKS["Tasks"]
    AGENTS["Assistants"]
    MEMORY["Memory"]
    APPROVALS["Approvals"]
    EVENTS["Application Events"]
    NOTIFY["Notifications"]
    AUDIT["Activity"]

    CHAT --> ORCH

    ORCH --> TASKS
    ORCH --> AGENTS
    ORCH --> MEMORY
    ORCH --> APPROVALS

    TASKS --> EVENTS
    AGENTS --> EVENTS
    MEMORY --> EVENTS
    APPROVALS --> EVENTS

    EVENTS --> NOTIFY
    EVENTS --> AUDIT
```

---

# 18. Assistant Integration Architecture

Concur uses provider-specific adapters to abstract differences between AI assistant platforms.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    ORCH["Concur Orchestrator"]

    INTERFACE["Assistant Provider Interface"]

    OPENAI["OpenAI Adapter"]
    GROK["Grok Adapter"]
    OPENBOT["Open Bot Adapter"]
    GENERIC["Generic Provider Adapter"]

    DOT["OpenAI Dot"]
    GBOT["Grok Bot"]
    OBOT["Open Bot"]
    OTHER["Other Compatible Bots"]

    ORCH --> INTERFACE

    INTERFACE --> OPENAI
    INTERFACE --> GROK
    INTERFACE --> OPENBOT
    INTERFACE --> GENERIC

    OPENAI <--> DOT
    GROK <--> GBOT
    OPENBOT <--> OBOT
    GENERIC <--> OTHER

    style INTERFACE fill:#18181b,color:#e4e4e7,stroke:#71717a
```

## 18.1 Provider Capabilities

Every provider adapter should declare its supported capabilities.

Examples include:

- Remote MCP tools.
- Incoming messages.
- Outgoing messages.
- Event-triggered execution.
- Webhook-triggered execution.
- Scheduled execution.
- Task delegation.
- Result reporting.
- File sharing.
- Usage reporting.
- Cancellation.

Concur must expose only functionality supported by the connected provider.

## 18.2 Integration Strategy

| Provider | Proposed Integration |
|---|---|
| OpenAI Dot | Remote MCP tools and authorized MCP Events |
| Grok Bot | Remote MCP tools and webhook-triggered routines |
| Open Bot | To be validated |
| Other Compatible Bots | Provider-specific MCP, events, or authorized APIs |

## 18.3 Provider Interface Boilerplate

```typescript
export interface ProviderCapabilities {
  messaging: boolean;
  remoteMcp: boolean;
  eventTriggers: boolean;
  webhooks: boolean;
  taskExecution: boolean;
  resultReporting: boolean;
  usageReporting: boolean;
  cancellation: boolean;
}

export interface DispatchTaskInput {
  taskId: string;
  assistantId: string;
  instruction: string;
  contextReferences: string[];
  idempotencyKey: string;
}

export interface DispatchReceipt {
  accepted: boolean;
  providerRunId?: string;
  message?: string;
}

export interface AssistantProvider {
  readonly providerId: string;

  getCapabilities(): ProviderCapabilities;

  validateConnection(
    assistantId: string
  ): Promise<boolean>;

  dispatchTask(
    input: DispatchTaskInput
  ): Promise<DispatchReceipt>;
}
```

Adapters must use official and authorized provider integration mechanisms.

---

# 19. MCP Communication Layer

Concur exposes an authenticated remote MCP server that connected assistants can use to retrieve authorized information and perform supported actions.

The MCP gateway is an application interface rather than the owner of business logic.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart LR
    AGENT["Connected Assistant"]

    MCP["Remote MCP Gateway"]

    AUTH["Authentication and Authorization"]

    MEMORY["Memory Service"]
    TASK["Task Service"]
    CHAT["Conversation Service"]
    ASSISTANTS["Assistant Service"]
    APPROVAL["Approval Service"]

    AGENT <--> MCP
    MCP --> AUTH

    AUTH --> MEMORY
    AUTH --> TASK
    AUTH --> CHAT
    AUTH --> ASSISTANTS
    AUTH --> APPROVAL
```

## 19.1 Proposed MCP Tools

| Tool | Responsibility |
|---|---|
| `get_context` | Retrieve authorized shared context |
| `search_memory` | Search relevant memories |
| `update_context` | Suggest or record context changes |
| `list_assistants` | Discover available assistants |
| `send_message` | Send a message to another assistant |
| `delegate_task` | Assign work to another assistant |
| `get_pending_tasks` | Retrieve pending assignments |
| `claim_task` | Claim an assigned task |
| `get_task_status` | Retrieve task progress |
| `update_task_status` | Report execution status |
| `submit_result` | Return completed work |
| `request_approval` | Request human authorization |
| `get_permissions` | Retrieve authorized permissions |

## 19.2 MCP Transport

The production MCP gateway should use authenticated remote HTTPS.

Stateless Streamable HTTP is preferred where supported by the connected provider.

Requirements:

- Authenticated requests.
- Scoped permissions.
- Tenant isolation.
- Schema validation.
- Rate limiting.
- Audit logging.
- Provider compatibility.
- Supported protocol versions.

## 19.3 MCP Events and Webhooks

MCP tools allow assistants to read information and perform actions.

Events and webhooks notify or activate authorized assistant workflows when relevant work becomes available.

MCP compatibility alone does not guarantee that a provider supports externally triggered assistant execution.

---

# 20. Agent-to-Agent Communication

Concur coordinates assistant communication through persistent messages, tasks, and provider-supported event delivery.

## 20.1 Example Collaboration

A user instructs OpenAI Dot to review a project with Grok Bot.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","actorBkg":"#27272a","actorBorder":"#52525b","actorTextColor":"#e4e4e7","actorLineColor":"#71717a","signalColor":"#a1a1aa","signalTextColor":"#e4e4e7","noteBkgColor":"#303030","noteTextColor":"#e4e4e7","noteBorderColor":"#52525b"}}}%%

sequenceDiagram
    participant D as OpenAI Dot
    participant C as Concur MCP
    participant DB as MongoDB
    participant W as Durable Workflow
    participant G as Grok Bot

    D->>C: Delegate task
    C->>DB: Persist task and outbox event
    C-->>D: Task accepted

    W->>DB: Process dispatch event
    W->>G: Trigger authorized webhook

    G-->>W: Dispatch acknowledged

    Note over W,G: No continuously running Concur function required

    G->>C: Claim assigned task
    G->>C: Retrieve authorized context
    C-->>G: Return context

    G->>G: Execute assigned task

    G->>C: Submit result
    C->>DB: Persist result and completion event

    W->>D: Deliver subscribed completion event

    D->>C: Retrieve task result
    C-->>D: Return completed result

    D->>D: Continue collaboration
```

A provider acknowledging the dispatch of a task does not necessarily indicate that the task has completed.

Concur tracks task acceptance, confirmed execution, and completion independently.

---

# 21. User-Initiated Collaboration

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    REQUEST["User Request"]

    MODE{"Collaboration Mode"}

    SINGLE["Individual Assistant"]
    AUTO["Automatic Assignment"]
    COLLAB["Multiple Assistants"]
    REVIEW["Second Opinion"]

    CREATE["Create Task or Workflow"]
    DISPATCH["Dispatch to Selected Assistants"]
    WAIT["Wait for Results"]
    PERSIST["Persist Results"]
    DISPLAY["Display Results in Concur Desktop"]

    REQUEST --> MODE

    MODE --> SINGLE
    MODE --> AUTO
    MODE --> COLLAB
    MODE --> REVIEW

    SINGLE --> CREATE
    AUTO --> CREATE
    COLLAB --> CREATE
    REVIEW --> CREATE

    CREATE --> DISPATCH --> WAIT --> PERSIST --> DISPLAY
```

## 21.1 Automatic Routing

For the MVP, automatic assignment should use deterministic routing rules.

Routing decisions may consider:

- Assistant capabilities.
- User preferences.
- Connection status.
- Task category.
- Required permissions.
- Existing responsibilities.
- Concurrent task limits.

An integrated LLM-powered router is not required for the initial version.

Where semantic interpretation is necessary, Concur may delegate that responsibility to an authorized connected assistant.

---

# 22. Shared Context Architecture

Concur provides a provider-independent context repository.

It does not assume unrestricted access to the private native memory or conversation history of connected AI providers.

Shared memory consists of information explicitly provided, imported through authorized mechanisms, or contributed by connected assistants.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart TD
    USER["User"]

    DOT["OpenAI Dot"]
    GROK["Grok Bot"]
    OTHER["Other Assistants"]

    ACCESS["Context Access Control"]

    subgraph SHARED["Concur Shared Memory"]
        PERSONAL["Personal Context"]
        PROJECT["Project Context"]
        OPERATIONAL["Operational Context"]
        HISTORY["Historical Context"]
    end

    DB[("MongoDB Atlas")]

    USER <--> ACCESS

    DOT <--> ACCESS
    GROK <--> ACCESS
    OTHER <--> ACCESS

    ACCESS <--> SHARED

    SHARED <--> DB
```

## 22.1 Memory Categories

### Personal Context

- Preferences
- Interests
- Communication style
- Skills
- Learning objectives
- Personal goals

### Project Context

- Project descriptions
- Requirements
- Documents
- Technical information
- Decisions
- Constraints

### Operational Context

- Active tasks
- Responsibilities
- Deadlines
- Dependencies
- Progress

### Historical Context

- Completed tasks
- Previous findings
- Important decisions
- Assistant contributions
- Lessons learned

## 22.2 Memory Record Boilerplate

```typescript
export interface MemoryRecord {
  id: string;
  userId: string;
  workspaceId?: string;

  category:
    | "personal"
    | "project"
    | "operational"
    | "historical";

  title: string;
  content: string;
  tags: string[];

  source: {
    type: "user" | "assistant" | "import";
    sourceId?: string;
  };

  visibility: "private" | "shared" | "restricted";

  allowedAssistantIds: string[];

  version: number;

  createdAt: Date;
  updatedAt: Date;
}
```

## 22.3 Context Management Rules

- Users retain control over their shared context.
- Assistants retrieve only relevant and authorized information.
- Every memory maintains source attribution.
- Important updates are versioned.
- Conflicting information must not be silently overwritten.
- Sensitive information is private by default.
- Users can revoke assistant access.
- Users can edit, export, or delete shared memory.
- Assistant-generated content is treated as untrusted input.

## 22.4 Context Retrieval Strategy

For the MVP:

- Structured filters.
- MongoDB indexes.
- Full-text or keyword search.
- Workspace-level context retrieval.
- Explicit memory references.

Semantic search and embeddings may be introduced later if justified by measured retrieval quality.

---

# 23. Task Lifecycle

Every delegated task maintains persistent execution state.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

stateDiagram-v2
    [*] --> Pending

    Pending --> Dispatching
    Pending --> Cancelled

    Dispatching --> Dispatched
    Dispatching --> RetryScheduled
    Dispatching --> UnknownOutcome

    Dispatched --> InProgress
    Dispatched --> Failed

    UnknownOutcome --> Dispatched: Confirmed
    UnknownOutcome --> RetryScheduled: Safe to retry
    UnknownOutcome --> Failed: Cannot reconcile

    InProgress --> AwaitingApproval
    InProgress --> Completed
    InProgress --> Failed

    AwaitingApproval --> Pending: Approved continuation
    AwaitingApproval --> Cancelled: Rejected

    RetryScheduled --> Dispatching
    RetryScheduled --> Failed: Retry limit reached

    Pending --> Failed: Deadline exceeded

    Completed --> [*]
    Failed --> [*]
    Cancelled --> [*]
```

## 23.1 Task Record Boilerplate

```typescript
export type TaskStatus =
  | "pending"
  | "dispatching"
  | "dispatched"
  | "unknown_outcome"
  | "in_progress"
  | "awaiting_approval"
  | "retry_scheduled"
  | "completed"
  | "failed"
  | "cancelled";

export interface Task {
  id: string;
  userId: string;

  workspaceId?: string;
  conversationId?: string;

  title: string;
  instruction: string;

  assignedAssistantId: string;
  delegatedByAssistantId?: string;

  parentTaskId?: string;
  dependencyTaskIds: string[];

  contextReferences: string[];

  status: TaskStatus;

  idempotencyKey: string;

  attemptCount: number;
  maxAttempts: number;

  providerRunId?: string;
  resultReference?: string;

  deadlineAt?: Date;

  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}
```

---

# 24. Serverless Durable Execution

Concur does not keep a serverless function active while an external assistant performs a long-running task.

Execution is divided into independently recoverable steps.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    REQUEST["Incoming Request"]
    FUNCTION["Serverless Function"]
    PERSIST["Persist Task and Outbox Event"]

    RESPONSE["Return Response"]

    WORKFLOW["Inngest Workflow"]
    DISPATCH["Dispatch Assistant"]
    WAIT["Durable Wait"]

    CALLBACK["Assistant Submits Result"]
    RESULT["Persist Result and Completion Event"]
    COMPLETE["Complete Workflow"]

    REQUEST --> FUNCTION --> PERSIST

    PERSIST --> RESPONSE
    PERSIST --> WORKFLOW

    WORKFLOW --> DISPATCH --> WAIT

    CALLBACK --> RESULT
    RESULT --> COMPLETE

    WAIT -. Resume on Completion Event .-> COMPLETE
```

## 24.1 Durable Workflow Responsibilities

Inngest or an equivalent service handles:

- Background execution.
- Event-driven workflows.
- Scheduled execution.
- Delayed execution.
- Event-based waiting.
- Automatic retries.
- Timeout handling.
- Concurrency controls.
- Failed delivery recovery.

## 24.2 Transactional Outbox

Task creation and dispatch scheduling must not depend on two unrelated successful operations.

Concur should persist the task and its corresponding outbox event within the same supported database transaction.

A durable dispatcher processes unpublished events.

Scheduled recovery checks ensure that failed or unpublished events can be recovered even when no new user requests arrive.

## 24.3 Delivery Recovery

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    PENDING["Pending Outbox Event"]
    SEND["Attempt Delivery"]

    CHECK{"Delivery Outcome"}

    SENT["Mark Delivered"]
    UNKNOWN["Reconcile Unknown Outcome"]
    RETRY["Schedule Retry"]
    FAILED["Dead Letter / Failed Event"]

    PENDING --> SEND --> CHECK

    CHECK -->|Success| SENT
    CHECK -->|Unknown| UNKNOWN
    CHECK -->|Transient Failure| RETRY
    CHECK -->|Permanent Failure| FAILED

    UNKNOWN -->|Confirmed Delivery| SENT
    UNKNOWN -->|Safe to Retry| RETRY
    UNKNOWN -->|Cannot Reconcile| FAILED

    RETRY --> SEND
```

Retries must use:

- Bounded attempts.
- Exponential backoff.
- Idempotency controls.
- Error classification.
- Dead-letter handling.
- Explicit handling of ambiguous dispatch outcomes.

---

# 25. Database Architecture

## 25.1 Centralized Cloud Database

MongoDB Atlas remains the authoritative application database.

### Proposed Collections

| Collection | Responsibility |
|---|---|
| `users` | User accounts and profiles |
| `sessions` | User authentication sessions |
| `accounts` | Authentication provider accounts |
| `assistants` | Connected assistant profiles |
| `assistant_credentials` | Encrypted integration credentials |
| `workspaces` | Personal and project workspaces |
| `conversations` | Conversation metadata |
| `messages` | User and assistant messages |
| `memories` | Shared memory |
| `memory_versions` | Memory revision history |
| `tasks` | Task records |
| `task_results` | Assistant outputs |
| `approvals` | Human approval requests |
| `notifications` | User notifications |
| `activity_logs` | Audit records |
| `event_subscriptions` | Authorized event subscriptions |
| `outbox_events` | Pending event deliveries |
| `processed_events` | Deduplication records |

## 25.2 Conceptual Data Relationships

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

erDiagram
    USER ||--o{ ASSISTANT : connects
    USER ||--o{ WORKSPACE : owns
    USER ||--o{ NOTIFICATION : receives

    WORKSPACE ||--o{ CONVERSATION : contains
    WORKSPACE ||--o{ MEMORY : stores
    WORKSPACE ||--o{ TASK : organizes

    CONVERSATION ||--o{ MESSAGE : contains
    CONVERSATION ||--o{ TASK : generates

    ASSISTANT ||--o{ TASK : executes
    ASSISTANT ||--o{ MESSAGE : contributes

    MEMORY ||--o{ MEMORY_VERSION : maintains

    TASK ||--o{ TASK_RESULT : produces
    TASK ||--o{ APPROVAL : requires
    TASK ||--o{ ACTIVITY_LOG : generates
    TASK ||--o{ OUTBOX_EVENT : emits
```

## 25.3 Local Desktop Storage

The desktop may optionally use SQLite or another appropriate local storage mechanism.

Possible local records:

- Cached conversations.
- Cached messages.
- Recent tasks.
- Pending offline requests.
- Application preferences.
- Synchronization checkpoints.

Provider connection credentials must remain in the cloud.

Desktop session credentials must use secure local storage rather than ordinary plaintext cache records.

---

# 26. Monorepo Folder and File Structure

Concur uses a pnpm workspace monorepo containing two independently deployable applications.

```text
concur/
│
├── apps/
│   │
│   ├── desktop/
│   │   │
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   │   ├── icons/
│   │   │   │   └── images/
│   │   │   │
│   │   │   ├── components/
│   │   │   │   ├── ui/
│   │   │   │   ├── layout/
│   │   │   │   │   ├── app-sidebar.tsx
│   │   │   │   │   ├── app-header.tsx
│   │   │   │   │   └── title-bar.tsx
│   │   │   │   └── shared/
│   │   │   │       ├── empty-state.tsx
│   │   │   │       ├── error-state.tsx
│   │   │   │       └── loading-state.tsx
│   │   │   │
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── onboarding/
│   │   │   │   ├── assistants/
│   │   │   │   ├── conversations/
│   │   │   │   ├── memory/
│   │   │   │   ├── tasks/
│   │   │   │   ├── approvals/
│   │   │   │   ├── activity/
│   │   │   │   ├── notifications/
│   │   │   │   └── settings/
│   │   │   │
│   │   │   ├── routes/
│   │   │   │   ├── __root.tsx
│   │   │   │   ├── index.tsx
│   │   │   │   ├── sign-in.tsx
│   │   │   │   ├── onboarding.tsx
│   │   │   │   ├── home.tsx
│   │   │   │   ├── chat/
│   │   │   │   │   ├── index.tsx
│   │   │   │   │   └── $conversationId.tsx
│   │   │   │   ├── tasks/
│   │   │   │   │   ├── index.tsx
│   │   │   │   │   └── $taskId.tsx
│   │   │   │   ├── memory.tsx
│   │   │   │   ├── assistants.tsx
│   │   │   │   ├── activity.tsx
│   │   │   │   └── settings.tsx
│   │   │   │
│   │   │   ├── layouts/
│   │   │   │   ├── auth-layout.tsx
│   │   │   │   └── workspace-layout.tsx
│   │   │   │
│   │   │   ├── hooks/
│   │   │   │
│   │   │   ├── services/
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── native.service.ts
│   │   │   │   ├── notification.service.ts
│   │   │   │   ├── sync.service.ts
│   │   │   │   └── update.service.ts
│   │   │   │
│   │   │   ├── stores/
│   │   │   │   ├── app.store.ts
│   │   │   │   ├── session.store.ts
│   │   │   │   └── preferences.store.ts
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   ├── api-client.ts
│   │   │   │   ├── query-client.ts
│   │   │   │   ├── router.ts
│   │   │   │   └── utils.ts
│   │   │   │
│   │   │   ├── config/
│   │   │   │   └── env.ts
│   │   │   │
│   │   │   ├── App.tsx
│   │   │   ├── main.tsx
│   │   │   ├── globals.css
│   │   │   └── vite-env.d.ts
│   │   │
│   │   ├── src-tauri/
│   │   │   ├── capabilities/
│   │   │   │   └── default.json
│   │   │   ├── icons/
│   │   │   ├── migrations/
│   │   │   ├── src/
│   │   │   │   ├── commands/
│   │   │   │   │   ├── mod.rs
│   │   │   │   │   ├── auth.rs
│   │   │   │   │   ├── files.rs
│   │   │   │   │   └── window.rs
│   │   │   │   ├── storage/
│   │   │   │   │   ├── mod.rs
│   │   │   │   │   ├── cache.rs
│   │   │   │   │   └── credentials.rs
│   │   │   │   ├── shortcuts.rs
│   │   │   │   ├── tray.rs
│   │   │   │   ├── notifications.rs
│   │   │   │   ├── lib.rs
│   │   │   │   └── main.rs
│   │   │   ├── build.rs
│   │   │   ├── Cargo.toml
│   │   │   ├── Cargo.lock
│   │   │   └── tauri.conf.json
│   │   │
│   │   ├── public/
│   │   ├── tests/
│   │   ├── .env.example
│   │   ├── components.json
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── web/
│       │
│       ├── public/
│       │   ├── images/
│       │   ├── logos/
│       │   ├── screenshots/
│       │   └── demos/
│       │
│       ├── content/
│       │   ├── docs/
│       │   └── changelog/
│       │
│       ├── src/
│       │   │
│       │   ├── app/
│       │   │   │
│       │   │   ├── (marketing)/
│       │   │   │   ├── layout.tsx
│       │   │   │   ├── page.tsx
│       │   │   │   ├── features/
│       │   │   │   │   └── page.tsx
│       │   │   │   ├── integrations/
│       │   │   │   │   └── page.tsx
│       │   │   │   ├── pricing/
│       │   │   │   │   └── page.tsx
│       │   │   │   ├── download/
│       │   │   │   │   └── page.tsx
│       │   │   │   ├── privacy/
│       │   │   │   │   └── page.tsx
│       │   │   │   └── terms/
│       │   │   │       └── page.tsx
│       │   │   │
│       │   │   ├── (auth)/
│       │   │   │   ├── layout.tsx
│       │   │   │   ├── sign-in/
│       │   │   │   │   └── page.tsx
│       │   │   │   ├── sign-up/
│       │   │   │   │   └── page.tsx
│       │   │   │   └── desktop-authorize/
│       │   │   │       └── page.tsx
│       │   │   │
│       │   │   ├── (resources)/
│       │   │   │   ├── docs/
│       │   │   │   │   ├── page.tsx
│       │   │   │   │   └── [...slug]/
│       │   │   │   │       └── page.tsx
│       │   │   │   └── changelog/
│       │   │   │       └── page.tsx
│       │   │   │
│       │   │   ├── api/
│       │   │   │   ├── auth/
│       │   │   │   │   └── [...all]/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── desktop/
│       │   │   │   │   ├── token/
│       │   │   │   │   │   └── route.ts
│       │   │   │   │   └── releases/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── assistants/
│       │   │   │   │   ├── route.ts
│       │   │   │   │   └── [assistantId]/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── conversations/
│       │   │   │   │   ├── route.ts
│       │   │   │   │   └── [conversationId]/
│       │   │   │   │       ├── route.ts
│       │   │   │   │       └── messages/
│       │   │   │   │           └── route.ts
│       │   │   │   ├── memory/
│       │   │   │   │   ├── route.ts
│       │   │   │   │   └── [memoryId]/
│       │   │   │   │       └── route.ts
│       │   │   │   ├── tasks/
│       │   │   │   │   ├── route.ts
│       │   │   │   │   └── [taskId]/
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
│       │   │   ├── layout.tsx
│       │   │   ├── globals.css
│       │   │   ├── sitemap.ts
│       │   │   ├── robots.ts
│       │   │   ├── opengraph-image.tsx
│       │   │   ├── error.tsx
│       │   │   └── not-found.tsx
│       │   │
│       │   ├── features/
│       │   │   ├── marketing/
│       │   │   │   └── components/
│       │   │   │       ├── hero.tsx
│       │   │   │       ├── assistant-integrations.tsx
│       │   │   │       ├── product-preview.tsx
│       │   │   │       ├── how-it-works.tsx
│       │   │   │       ├── use-cases.tsx
│       │   │   │       ├── pricing-section.tsx
│       │   │   │       ├── faq.tsx
│       │   │   │       └── download-cta.tsx
│       │   │   ├── downloads/
│       │   │   │   ├── components/
│       │   │   │   │   ├── download-button.tsx
│       │   │   │   │   ├── platform-selector.tsx
│       │   │   │   │   └── release-information.tsx
│       │   │   │   └── utils/
│       │   │   │       └── detect-platform.ts
│       │   │   └── auth/
│       │   │
│       │   ├── components/
│       │   │   ├── ui/
│       │   │   ├── layout/
│       │   │   │   ├── navbar.tsx
│       │   │   │   └── footer.tsx
│       │   │   └── shared/
│       │   │
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   │   ├── auth.config.ts
│       │   │   │   ├── auth.service.ts
│       │   │   │   ├── desktop-auth.service.ts
│       │   │   │   ├── auth.policy.ts
│       │   │   │   └── index.ts
│       │   │   │
│       │   │   ├── users/
│       │   │   │   ├── user.entity.ts
│       │   │   │   ├── user.repository.ts
│       │   │   │   ├── user.service.ts
│       │   │   │   └── index.ts
│       │   │   │
│       │   │   ├── workspaces/
│       │   │   ├── assistants/
│       │   │   │   ├── assistant.entity.ts
│       │   │   │   ├── assistant.repository.ts
│       │   │   │   ├── assistant.service.ts
│       │   │   │   ├── assistant.policy.ts
│       │   │   │   ├── assistant.events.ts
│       │   │   │   └── index.ts
│       │   │   │
│       │   │   ├── conversations/
│       │   │   │   ├── conversation.entity.ts
│       │   │   │   ├── conversation.repository.ts
│       │   │   │   ├── conversation.service.ts
│       │   │   │   ├── message.entity.ts
│       │   │   │   ├── message.repository.ts
│       │   │   │   ├── message.service.ts
│       │   │   │   └── index.ts
│       │   │   │
│       │   │   ├── memory/
│       │   │   │   ├── memory.entity.ts
│       │   │   │   ├── memory.repository.ts
│       │   │   │   ├── memory.service.ts
│       │   │   │   ├── memory.policy.ts
│       │   │   │   ├── memory.versioning.ts
│       │   │   │   ├── memory.events.ts
│       │   │   │   └── index.ts
│       │   │   │
│       │   │   ├── tasks/
│       │   │   │   ├── task.entity.ts
│       │   │   │   ├── task.repository.ts
│       │   │   │   ├── task.service.ts
│       │   │   │   ├── task.transitions.ts
│       │   │   │   ├── task.policy.ts
│       │   │   │   ├── task.events.ts
│       │   │   │   └── index.ts
│       │   │   │
│       │   │   ├── orchestration/
│       │   │   │   ├── orchestration.service.ts
│       │   │   │   ├── assistant-router.ts
│       │   │   │   ├── task-dispatcher.ts
│       │   │   │   ├── collaboration.service.ts
│       │   │   │   ├── routing.policy.ts
│       │   │   │   └── delegation.policy.ts
│       │   │   │
│       │   │   ├── approvals/
│       │   │   ├── notifications/
│       │   │   └── activity/
│       │   │
│       │   ├── integrations/
│       │   │   ├── releases/
│       │   │   │   ├── release.service.ts
│       │   │   │   ├── release.types.ts
│       │   │   │   └── release-provider.interface.ts
│       │   │   └── providers/
│       │   │       ├── provider.interface.ts
│       │   │       ├── provider.types.ts
│       │   │       ├── provider.registry.ts
│       │   │       ├── openai/
│       │   │       │   ├── openai.adapter.ts
│       │   │       │   ├── openai.events.ts
│       │   │       │   └── openai.schemas.ts
│       │   │       ├── grok/
│       │   │       │   ├── grok.adapter.ts
│       │   │       │   ├── grok.webhook.ts
│       │   │       │   └── grok.schemas.ts
│       │   │       ├── openbot/
│       │   │       │   └── openbot.adapter.ts
│       │   │       └── generic/
│       │   │           └── generic.adapter.ts
│       │   │
│       │   ├── mcp/
│       │   │   ├── server.ts
│       │   │   ├── transport.ts
│       │   │   ├── authenticate.ts
│       │   │   ├── authorize.ts
│       │   │   ├── tool-registry.ts
│       │   │   ├── events/
│       │   │   │   ├── event-registry.ts
│       │   │   │   ├── subscription.service.ts
│       │   │   │   └── event-delivery.ts
│       │   │   └── tools/
│       │   │       ├── assistant.tools.ts
│       │   │       ├── conversation.tools.ts
│       │   │       ├── memory.tools.ts
│       │   │       ├── task.tools.ts
│       │   │       └── approval.tools.ts
│       │   │
│       │   ├── workflows/
│       │   │   ├── client.ts
│       │   │   ├── events.ts
│       │   │   ├── registry.ts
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
│       │   │   │   ├── mongodb.ts
│       │   │   │   ├── collections.ts
│       │   │   │   ├── indexes.ts
│       │   │   │   └── repositories/
│       │   │   ├── events/
│       │   │   │   ├── event-dispatcher.ts
│       │   │   │   ├── event.types.ts
│       │   │   │   ├── outbox.repository.ts
│       │   │   │   └── idempotency.service.ts
│       │   │   ├── security/
│       │   │   │   ├── encryption.ts
│       │   │   │   ├── credentials.ts
│       │   │   │   ├── rate-limit.ts
│       │   │   │   └── webhook-verification.ts
│       │   │   ├── storage/
│       │   │   └── observability/
│       │   │
│       │   ├── composition/
│       │   │   └── services.ts
│       │   ├── config/
│       │   │   ├── env.ts
│       │   │   ├── site.config.ts
│       │   │   └── feature-flags.ts
│       │   ├── lib/
│       │   └── shared/
│       │
│       ├── tests/
│       ├── .env.example
│       ├── components.json
│       ├── next.config.ts
│       ├── tsconfig.json
│       ├── vercel.json
│       └── package.json
│
├── packages/
│   │
│   ├── contracts/
│   │   ├── src/
│   │   │   ├── assistant.types.ts
│   │   │   ├── conversation.types.ts
│   │   │   ├── memory.types.ts
│   │   │   ├── task.types.ts
│   │   │   ├── event.types.ts
│   │   │   ├── release.types.ts
│   │   │   ├── schemas/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── api-client/
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── assistants.ts
│   │   │   ├── conversations.ts
│   │   │   ├── memory.ts
│   │   │   ├── tasks.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── ui/
│   │   ├── src/
│   │   │   ├── components/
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
│   ├── design-system.md
│   ├── integrations.md
│   ├── security.md
│   ├── contributing.md
│   └── adr/
│
├── scripts/
│   ├── create-indexes.ts
│   └── seed.ts
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── security.yml
│       ├── deploy-web.yml
│       └── release-desktop.yml
│
├── .gitignore
├── compose.yaml
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── turbo.json
├── package.json
└── README.md
```

This structure represents the intended architectural boundaries.

Not every module or file needs to be implemented before releasing the MVP.

---

# 27. Folder Responsibilities

| Directory | Responsibility |
|---|---|
| `apps/desktop` | Native Tauri desktop application |
| `apps/web` | Public website and serverless cloud backend |
| `apps/web/src/app` | Next.js pages, layouts, and API entry points |
| `apps/web/src/features` | Public website feature implementations |
| `apps/web/src/modules` | Backend business logic |
| `apps/web/src/integrations` | External provider implementations |
| `apps/web/src/mcp` | MCP transport, authorization, tools, and events |
| `apps/web/src/workflows` | Durable asynchronous workflows |
| `apps/web/src/infrastructure` | Database, storage, security, and infrastructure |
| `packages/contracts` | Shared DTOs, types, and validation schemas |
| `packages/api-client` | Shared platform-independent API client |
| `packages/ui` | Reusable UI primitives and design tokens |
| `packages/config` | Shared development configuration |
| `docs` | Technical and product documentation |
| `.github/workflows` | CI/CD and release automation |

## 27.1 Dependency Rules

- Desktop code communicates with the cloud through authorized interfaces.
- Route handlers validate requests and invoke module services.
- MCP tools invoke the same services as HTTP API routes.
- Modules expose public interfaces.
- Repository interfaces belong to business modules.
- Repository implementations belong to infrastructure.
- Provider-specific logic belongs to integration adapters.
- Durable workflow handlers invoke application services.
- Shared packages must not expose server-only infrastructure to clients.
- Frontend applications must not import database credentials or privileged backend code.
- Cross-module access occurs through public interfaces or explicit events.
- Sensitive environment variables remain server-side.

## 27.2 Shared UI Strategy

Shadcn UI should be used across both applications.

The shared UI package may contain:

- Design tokens.
- Typography.
- Color variables.
- Button primitives.
- Inputs.
- Dialogs.
- Cards.
- Icons.
- Common accessibility utilities.

Website-specific marketing components remain in `apps/web`.

Desktop-specific components remain in `apps/desktop`.

Only components that are genuinely reusable across both applications should be extracted.

Native Tauri functionality and Next.js-specific functionality should not be embedded into shared UI primitives.

---

# 28. Monorepo Configuration Boilerplate

## 28.1 pnpm-workspace.yaml

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

## 28.2 Root package.json

```json
{
  "name": "concur",
  "private": true,
  "scripts": {
    "dev:desktop": "pnpm --filter @concur/desktop tauri dev",
    "dev:web": "pnpm --filter @concur/web dev",
    "build:desktop": "pnpm --filter @concur/desktop tauri build",
    "build:web": "pnpm --filter @concur/web build",
    "lint": "pnpm -r --if-present lint",
    "typecheck": "pnpm -r --if-present typecheck",
    "test": "pnpm -r --if-present test"
  }
}
```

A specific pnpm version should be pinned during project initialization.

## 28.3 Desktop package.json

```json
{
  "name": "@concur/desktop",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "tauri": "tauri",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```

## 28.4 Web package.json

```json
{
  "name": "@concur/web",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "start": "next start",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```

These are configuration boilerplates.

Dependencies, package versions, and generated framework configuration should be added during project initialization.

---

# 29. Desktop Configuration

## 29.1 Tauri Configuration Boilerplate

`apps/desktop/src-tauri/tauri.conf.json`

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Concur",
  "version": "0.1.0",
  "identifier": "com.concur.desktop",
  "build": {
    "beforeDevCommand": "pnpm dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "pnpm build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "Concur",
        "width": 1200,
        "height": 800,
        "minWidth": 800,
        "minHeight": 600,
        "resizable": true
      }
    ]
  },
  "bundle": {
    "active": true,
    "targets": "all"
  }
}
```

The application identifier is provisional and should be finalized before distribution.

Additional security configuration, plugin permissions, installer settings, signing, Content Security Policy, and updater configuration must be added before production distribution.

## 29.2 Vite Configuration Boilerplate

`apps/desktop/vite.config.ts`

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      "@": fileURLToPath(
        new URL("./src", import.meta.url)
      )
    }
  },

  clearScreen: false,

  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"]
    }
  }
});
```

## 29.3 Desktop Environment Variables

`apps/desktop/.env.example`

```env
VITE_CONCUR_API_URL=http://localhost:3000/api
VITE_CONCUR_WEB_URL=http://localhost:3000
VITE_APP_ENV=development
```

Vite environment variables exposed to the frontend are public application configuration.

Sensitive secrets must never be stored in frontend environment variables.

---

# 30. Next.js Configuration

## 30.1 Next.js Configuration Boilerplate

`apps/web/next.config.ts`

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@concur/contracts",
    "@concur/api-client",
    "@concur/ui"
  ]
};

export default nextConfig;
```

The Next.js application must retain its server runtime capabilities.

Do not configure the entire Next.js application using `output: "export"` because the application includes server-side APIs, authentication, MCP endpoints, and webhook handlers.

## 30.2 Vercel Project Configuration

```text
Project Name: Concur Web

Framework: Next.js

Root Directory: apps/web

Deployment:
- Public website
- Authentication
- Cloud REST API
- Remote MCP gateway
- Webhook handlers
- Inngest endpoint
```

Ensure workspace packages outside the application directory are included in the monorepo build.

## 30.3 Web Environment Variables

`apps/web/.env.example`

```env
# Application
NODE_ENV=development
APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/?replicaSet=rs0&directConnection=true
MONGODB_DATABASE=concur

# Authentication
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Durable Execution
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=

# Development Encryption
CREDENTIALS_ENCRYPTION_KEY=

# Object Storage
STORAGE_ENDPOINT=
STORAGE_REGION=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=

# Desktop Release Distribution
RELEASES_BASE_URL=
RELEASE_MANIFEST_URL=

# Observability
SENTRY_DSN=
LOG_LEVEL=info
```

User-specific assistant credentials, webhook keys, callback signing secrets, and authorized event subscriptions must not be stored as global environment variables.

They must be securely stored and associated with the corresponding user and assistant connection.

Production credential encryption should use appropriate managed key storage and rotation mechanisms.

---

# 31. Local Development Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    BROWSER["Browser"]

    DESKTOP["Tauri Desktop Dev App<br/>Port 1420"]

    WEB["Next.js Web and Cloud App<br/>Port 3000"]

    MONGO[("Docker MongoDB<br/>Port 27017")]

    INNGEST["Inngest Development Server"]

    TUNNEL["Authorized Public HTTPS Tunnel"]

    BOTS["External AI Assistants"]

    BROWSER <--> WEB
    DESKTOP <--> WEB

    WEB <--> MONGO
    WEB <--> INNGEST

    BOTS <--> TUNNEL
    TUNNEL <--> WEB
```

## 31.1 Docker Compose Boilerplate

Local MongoDB should support replica-set transactions when testing the transactional outbox.

`compose.yaml`

```yaml
services:
  mongodb:
    image: mongo:8
    container_name: concur-mongodb
    command:
      - mongod
      - --replSet
      - rs0
      - --bind_ip_all
    ports:
      - "127.0.0.1:27017:27017"
    environment:
      MONGO_INITDB_DATABASE: concur
    volumes:
      - mongodb_data:/data/db
    restart: unless-stopped

volumes:
  mongodb_data:
```

Start MongoDB:

```bash
docker compose up -d
```

After MongoDB is ready, initialize the local replica set once:

```bash
docker compose exec mongodb mongosh --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
```

This configuration is for isolated local development only.

Production databases must enforce authentication, network access restrictions, backups, monitoring, and encryption.

## 31.2 Running the Applications

Install workspace dependencies:

```bash
pnpm install
```

Start the public website and cloud backend:

```bash
pnpm dev:web
```

Start the desktop application:

```bash
pnpm dev:desktop
```

Run the Inngest development environment separately according to the installed SDK and development tooling.

External cloud-hosted assistants require an authorized, reachable HTTPS MCP endpoint for integration testing.

---

# 32. Authentication Architecture

Concur maintains three distinct authentication boundaries:

1. User authentication.
2. Desktop application session authentication.
3. Connected assistant authentication.

## 32.1 User Authentication

Better Auth handles the web application's user authentication.

Supported login methods may include:

- Email and password.
- Google OAuth.
- Email verification.
- Additional providers when justified.

The public website provides registration and authentication pages.

## 32.2 Desktop Authentication

Desktop authentication should use the system browser rather than embedding third-party login pages inside a privileged WebView.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","actorBkg":"#27272a","actorBorder":"#52525b","actorTextColor":"#e4e4e7","signalColor":"#a1a1aa","signalTextColor":"#e4e4e7"}}}%%

sequenceDiagram
    participant D as Concur Desktop
    participant B as System Browser
    participant W as Concur Web
    participant S as Secure Storage

    D->>D: Generate state and PKCE challenge
    D->>B: Open authorization URL

    B->>W: Authenticate user
    W-->>B: Redirect with short-lived authorization code

    B-->>D: Return authorization callback

    D->>W: Exchange code and verifier

    W-->>D: Return desktop session credentials

    D->>S: Store credentials securely

    D->>W: Make authenticated requests
```

The callback may use an application deep link or another supported secure native authorization mechanism.

The desktop authentication exchange must be explicitly implemented and validated rather than assuming a browser session cookie can be reused automatically inside Tauri.

Authorization codes must be:

- Short-lived.
- Single-use.
- Bound to the original authentication request.
- Protected through PKCE and state validation.

## 32.3 Assistant Authentication

Connected assistants authenticate independently using supported mechanisms such as:

- OAuth.
- Scoped access tokens.
- Revocable integration credentials.
- Provider-authorized event subscriptions.

A connected assistant must never inherit unrestricted user access.

---

# 33. Security and Privacy

Concur handles potentially sensitive personal information and cross-provider communication.

Security and privacy are foundational architectural requirements.

## 33.1 Tenant Isolation

Every user-owned resource must be isolated by user or workspace ownership.

Authorization must be enforced server-side.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    A["User A Assistants"]
    B["User B Assistants"]

    AUTH["Identity and Permission Gateway"]

    DA["User A Context"]
    DB["User B Context"]

    A --> AUTH
    B --> AUTH

    AUTH -->|Authorized for A| DA
    AUTH -->|Authorized for B| DB
```

## 33.2 Authorization Requirements

Every operation must validate:

- Authenticated identity.
- User ownership.
- Assistant identity.
- Workspace membership.
- Requested resource.
- Required permissions.
- Context visibility.
- Execution restrictions.

## 33.3 Desktop Security

- Restrict Tauri commands using granular capabilities.
- Enable only necessary native plugins.
- Restrict filesystem access.
- Avoid unrestricted shell execution.
- Store session credentials securely.
- Validate all IPC arguments.
- Configure restrictive Content Security Policy.
- Open untrusted external links outside privileged application windows.
- Verify signed application updates.

## 33.4 Website and Cloud Security

- Encrypt provider integration credentials.
- Verify webhook signatures.
- Prevent webhook replay attacks.
- Validate outbound webhook destinations against SSRF.
- Enforce per-user and per-assistant rate limits.
- Validate incoming requests and tool arguments.
- Maintain audit logs.
- Prevent cross-tenant access.
- Support deletion and export of user data.
- Apply appropriate data retention policies.
- Protect authentication callbacks.
- Restrict cross-origin requests to authorized origins.
- Never expose server secrets through public website bundles.

## 33.5 AI Security

Messages, memories, documents, and assistant outputs must be treated as untrusted input.

Controls must address:

- Prompt injection.
- Unauthorized context disclosure.
- Malicious delegated instructions.
- Credential exfiltration.
- Unapproved external actions.
- Cross-assistant permission escalation.

---

# 34. Reliability and Agent Governance

## 34.1 Loop Prevention

Assistants must not continuously delegate work to one another.

Controls include:

- Maximum delegation depth.
- Maximum collaboration rounds.
- Maximum tasks per workflow.
- Duplicate task detection.
- Circular dependency detection.
- Execution deadlines.
- User-defined usage limits.

## 34.2 Idempotency

The following operations must support idempotency:

- Task creation.
- Task claims.
- Task dispatch.
- Result submission.
- Webhook processing.
- Event delivery.
- Offline request synchronization.

Repeated requests must not create unintended duplicate work or side effects.

## 34.3 Human Oversight

Users must be able to:

- Pause collaboration workflows.
- Revoke context access.
- Disconnect assistants.
- Reject approval requests.
- Cancel supported tasks.
- Inspect execution history.
- Configure sharing preferences.

Where external providers do not support cancellation, Concur must distinguish stopping platform-controlled activities from terminating external execution.

---

# 35. Performance Considerations

## 35.1 Desktop Performance

- Keep the native application bundle lightweight.
- Avoid unnecessary background processes.
- Lazy-load expensive frontend features.
- Virtualize long conversation histories.
- Cache frequently accessed application data.
- Minimize unnecessary React re-renders.
- Use TanStack Query for server-state management.
- Use native Rust commands only where OS integration or security requires them.

## 35.2 Website Performance

- Prerender public marketing pages when possible.
- Optimize screenshots and demonstration assets.
- Lazy-load non-critical media.
- Avoid unnecessary client-side JavaScript.
- Use CDN-delivered static assets.
- Maintain accessible and responsive layouts.
- Cache public release metadata appropriately.
- Keep installer binaries separate from website deployment bundles.

## 35.3 Cloud Performance

- Keep API and MCP handlers short-lived.
- Persist state outside serverless function memory.
- Perform long-running operations asynchronously.
- Reuse database connections where supported.
- Index frequently queried database fields.
- Paginate messages, memories, and activity records.
- Retrieve only relevant context.
- Avoid transmitting excessive conversation history.
- Batch compatible events.
- Limit unnecessary provider triggers.
- Use object storage for large artifacts.

## 35.4 Real-Time Communication

For the MVP:

- HTTP polling for task and activity updates.
- SSE where continuous server-to-client updates are necessary.

WebSockets may be introduced when bidirectional communication requirements justify them.

All persistent connections must support reconnection and state recovery.

---

# 36. Desktop Distribution Architecture

The desktop application is distributed independently from the Next.js application.

Large desktop installer files should not be bundled directly into the Vercel deployment.

Instead, use dedicated release artifact storage.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart TD
    REPO["Concur Monorepo"]

    CI["GitHub Actions"]

    BUILD["Build Tauri Application"]

    SIGN["Sign Release Artifacts"]

    RELEASES["GitHub Releases or Object Storage"]

    MANIFEST["Release and Update Metadata"]

    WEBSITE["Concur Download Page"]

    USER["User"]

    INSTALLED["Installed Concur Desktop"]

    REPO --> CI
    CI --> BUILD
    BUILD --> SIGN
    SIGN --> RELEASES
    RELEASES --> MANIFEST

    WEBSITE --> MANIFEST

    USER --> WEBSITE
    WEBSITE -->|Download Link| RELEASES

    USER --> INSTALLED

    INSTALLED -->|Check for Updates| MANIFEST
    INSTALLED -->|Download Verified Update| RELEASES
```

## 36.1 Release Storage Options

### GitHub Releases

Recommended for the initial MVP when release assets can be made appropriately accessible.

A separate public release repository may be used if the main application source code is private.

### S3-Compatible Object Storage

Suitable for independent artifact hosting, CDN delivery, custom download infrastructure, and greater release distribution control.

## 36.2 Installer Targets

| Platform | Installer Options |
|---|---|
| Windows | NSIS executable or MSI |
| macOS | DMG or application bundle |
| Linux | AppImage, DEB, or RPM |

Windows should be prioritized during the initial release.

## 36.3 Release Metadata

The website should retrieve release information from an authoritative release manifest or release provider.

Example:

```typescript
export interface DesktopRelease {
  version: string;
  channel: "stable" | "beta";
  publishedAt: string;
  releaseNotesUrl?: string;

  artifacts: {
    platform: "windows" | "macos" | "linux";
    architecture: "x64" | "arm64";
    installerType: string;
    downloadUrl: string;
    sizeBytes?: number;
    checksum?: string;
  }[];
}
```

Website-facing release metadata and Tauri updater metadata may use separate manifests because automatic updates have provider-specific signature and configuration requirements.

Both should reference the same authoritative release version.

## 36.4 Desktop Release Requirements

- Versioned desktop installers.
- Signed production artifacts.
- Platform-specific release notes.
- Release metadata.
- Trusted download locations.
- Installer integrity verification.
- Update signature verification.
- Rollback and recovery consideration.

## 36.5 Automatic Updates

Tauri Updater may be introduced once signed desktop release distribution is established.

The installed application should:

1. Check the authorized update endpoint.
2. Compare the available version with the installed version.
3. Download the appropriate update artifact.
4. Verify the update signature.
5. Request user authorization where appropriate.
6. Apply the update safely.

---

# 37. Deployment Architecture

The two applications have separate deployment pipelines within the same repository.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart TD
    REPO["Concur GitHub Monorepo"]

    CI["GitHub Actions CI"]

    subgraph WEB["Web Deployment"]
        WEB_BUILD["Next.js Build"]
        VERCEL["Vercel"]
        LANDING["Public Website"]
        API["Serverless Cloud Backend"]
    end

    subgraph DESKTOP["Desktop Distribution"]
        DESKTOP_BUILD["Tauri Build"]
        RELEASE["Signed Release Artifacts"]
        WINDOWS["Windows Installer"]
        MACOS["macOS Application"]
        LINUX["Linux Package"]
    end

    STORAGE["Release Storage"]

    USER["Installed Concur Desktop"]

    REPO --> CI

    CI --> WEB_BUILD
    CI --> DESKTOP_BUILD

    WEB_BUILD --> VERCEL

    VERCEL --> LANDING
    VERCEL --> API

    DESKTOP_BUILD --> RELEASE

    RELEASE --> WINDOWS
    RELEASE --> MACOS
    RELEASE --> LINUX

    WINDOWS --> STORAGE
    MACOS --> STORAGE
    LINUX --> STORAGE

    LANDING -->|Download Links| STORAGE

    STORAGE --> USER

    USER <-->|HTTPS| API
```

## 37.1 Web Deployment Pipeline

1. Validate TypeScript.
2. Run frontend and backend tests.
3. Validate environment configuration.
4. Build the Next.js application.
5. Deploy to Vercel.
6. Register durable workflow functions.
7. Verify website availability.
8. Verify API and MCP endpoint availability.
9. Monitor deployment health.

## 37.2 Desktop Release Pipeline

1. Run frontend tests.
2. Run Rust tests.
3. Build frontend assets.
4. Build Tauri application.
5. Generate platform-specific installers.
6. Sign release artifacts.
7. Publish release artifacts.
8. Publish release metadata.
9. Update website download information.
10. Update automatic update metadata where supported.

macOS distribution requires appropriate macOS build infrastructure and signing or notarization configuration.

## 37.3 Deployment Summary

| Component | Deployment |
|---|---|
| Public Website | Vercel |
| Cloud Backend | Same Vercel project |
| Desktop Application | Native installers |
| Desktop Release Storage | GitHub Releases or object storage |
| Shared Database | MongoDB Atlas |
| Durable Execution | Inngest |
| Artifact Storage | S3-compatible storage |

---

# 38. Testing Strategy

| Testing Type | Responsibility |
|---|---|
| Unit Testing | Business rules and module services |
| Integration Testing | Database, API, MCP, and workflow interactions |
| Provider Contract Testing | Provider-specific assumptions and message formats |
| Website End-to-End Testing | Navigation, authentication, and downloads |
| Desktop Frontend Testing | Interface interactions and application state |
| Native Testing | Tauri commands and platform functionality |
| Security Testing | Authorization, isolation, and credential handling |
| Recovery Testing | Retries, duplicate deliveries, crashes, and timeouts |
| Release Testing | Installer availability, signatures, and update metadata |

## 38.1 Critical Test Scenarios

- An assistant cannot access another user's memory.
- Duplicate webhook delivery does not duplicate a task.
- A provider acknowledgment does not mark a task completed.
- Failed dispatches can be recovered.
- An unauthorized assistant cannot delegate a restricted task.
- A revoked assistant cannot access shared context.
- The desktop application can reconnect after network loss.
- Task state remains available after closing the application.
- Cloud collaboration continues independently of the desktop client.
- Collaboration terminates when execution limits are reached.
- Sensitive actions remain subject to approval.
- The public download page displays only available installers.
- Published installer links resolve to the expected version.
- The desktop application rejects invalid update signatures.
- Authentication callbacks cannot be replayed.

---

# 39. MVP Development Roadmap

## Phase 0 — Interoperability Proof of Concept

Before building the full consumer application:

- [ ] Validate remote MCP connectivity.
- [ ] Connect an eligible OpenAI Dot account.
- [ ] Connect an eligible Grok Bot account.
- [ ] Validate authorized event subscriptions.
- [ ] Validate Grok Bot webhook execution.
- [ ] Exchange messages between both assistants.
- [ ] Delegate a task.
- [ ] Retrieve shared context.
- [ ] Submit a completed result.
- [ ] Verify a complete collaboration round trip.

This phase validates the product's core technical assumptions before extensive UI development.

## Phase 1 — Foundational Infrastructure

- [ ] Initialize pnpm monorepo.
- [ ] Initialize Tauri desktop application.
- [ ] Initialize React and Vite.
- [ ] Initialize Next.js web application.
- [ ] Configure MongoDB.
- [ ] Integrate Better Auth.
- [ ] Implement desktop authentication.
- [ ] Configure shared contracts.
- [ ] Establish modular monolith boundaries.
- [ ] Initialize shared design tokens and Shadcn UI.

## Phase 2 — Assistant Connectivity

- [ ] Assistant management.
- [ ] Remote MCP gateway.
- [ ] Provider adapter registry.
- [ ] OpenAI Dot integration.
- [ ] Grok Bot integration.
- [ ] Assistant capabilities.
- [ ] Assistant permissions.
- [ ] Guided connection onboarding.

## Phase 3 — Shared Memory

- [ ] Personal context.
- [ ] Project context.
- [ ] Context retrieval.
- [ ] Assistant-specific access controls.
- [ ] Memory revision history.
- [ ] Memory management interface.

## Phase 4 — Collaboration

- [ ] Unified conversations.
- [ ] Agent-to-agent messaging.
- [ ] Task delegation.
- [ ] Task lifecycle management.
- [ ] Durable workflows.
- [ ] Retry and recovery.
- [ ] Loop prevention.

## Phase 5 — Consumer Desktop Experience

- [ ] Home dashboard.
- [ ] Conversation interface.
- [ ] Task management interface.
- [ ] Shared memory interface.
- [ ] Assistant management.
- [ ] Activity center.
- [ ] Notifications.
- [ ] System tray.
- [ ] Global shortcuts.

## Phase 6 — Public Website

- [ ] Landing page.
- [ ] Product feature sections.
- [ ] Supported integrations.
- [ ] Product screenshots and demonstrations.
- [ ] Download page.
- [ ] Frequently asked questions.
- [ ] Authentication pages.
- [ ] Privacy policy.
- [ ] Terms and conditions.
- [ ] SEO metadata.
- [ ] Sitemap and robots configuration.

## Phase 7 — Desktop Distribution

- [ ] Windows installer.
- [ ] Release artifact storage.
- [ ] GitHub Actions desktop release workflow.
- [ ] Release metadata.
- [ ] Website download integration.
- [ ] Production code signing.
- [ ] Release validation.
- [ ] Basic update strategy.

## Future Scope

- Open Bot integration.
- Additional compatible AI assistants.
- Semantic memory retrieval.
- Advanced automatic assistant routing.
- Quick access desktop window.
- Offline request synchronization.
- macOS and Linux distribution.
- Signed automatic updates.
- Mobile companion application.
- Additional real-time communication capabilities.
- Browser-based Concur workspace.

---

# 40. MVP Success Criteria

The MVP is considered technically successful when:

1. A user can discover Concur through its public website.
2. A user can download and install Concur Desktop.
3. A user can authenticate into the desktop application.
4. A user can connect at least two supported AI assistants.
5. Connected assistants can retrieve authorized shared context.
6. One assistant can delegate a task to another assistant.
7. A delegated task can complete without keeping a serverless function continuously running.
8. Concur can receive and persist the completed result.
9. The original assistant can retrieve or receive the result.
10. The user can monitor the collaboration lifecycle.
11. Failed deliveries can be recovered.
12. Users can control and revoke assistant permissions.
13. Cloud-connected assistants can continue working when the desktop application is closed.
14. The core collaboration workflow can operate without direct paid model API calls from Concur.
15. A non-technical user can understand the interface without learning MCP or webhook concepts.
16. Desktop release distribution can be managed independently of the web deployment.

---

# 41. Infrastructure Cost Strategy

Concur aims to minimize direct inference costs by using authorized execution capabilities from the user's existing connected assistants.

Primary operating expenses may include:

- Serverless application compute.
- Website hosting and bandwidth.
- MongoDB database operations.
- Object storage.
- Durable workflow execution.
- Network traffic.
- Authentication infrastructure.
- Monitoring.
- Desktop distribution bandwidth.
- Platform-specific code signing.

Concur must not assume that subscription-based assistant execution is unlimited or free.

External providers may impose usage allowances, execution limits, additional charges, and integration restrictions.

## 41.1 Serverless-First Strategy

Serverless deployment is appropriate for the initial product because:

- The cloud backend primarily processes short-lived requests.
- Assistant inference occurs outside Concur's infrastructure.
- Communication is largely event-driven.
- Inngest handles durable asynchronous execution.
- Persistent application processes are not initially necessary.
- Infrastructure can scale with demand.

## 41.2 Shared Website and Backend Deployment

Keeping the public website and cloud backend within one Next.js deployment reduces initial architectural complexity.

It avoids maintaining a separate marketing deployment until independent scaling or operational requirements justify the separation.

## 41.3 Desktop Distribution Costs

Desktop releases should be delivered through dedicated artifact hosting.

This separates installer bandwidth and binary storage from application compute.

---

# 42. Architecture Evolution Strategy

Concur should remain serverless-first until measurable requirements justify additional infrastructure.

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024"}}}%%

flowchart LR
    MVP["Desktop + Serverless Web Modular Monolith"]

    GROWTH["Managed Infrastructure Expansion"]

    HYBRID["Dedicated Agent Gateway"]

    SCALE["Independent Services Where Justified"]

    MVP --> GROWTH --> HYBRID --> SCALE

    style MVP fill:#18181b,color:#e4e4e7,stroke:#71717a
```

Potential migration triggers:

- Sustained orchestration workloads.
- Persistent connection requirements.
- Provider integrations requiring continuously running processes.
- High event processing volume.
- Unfavorable measured infrastructure costs.
- Serverless execution limitations.
- Independent scaling requirements.

Potential extraction candidates:

1. MCP Gateway
2. Event Dispatcher
3. Orchestration Engine
4. Real-Time Communication Gateway
5. Memory Retrieval Service
6. Public Marketing Website

Microservices and additional deployments should not be introduced unless justified by actual operational or scaling requirements.

---

# 43. Integration Constraints

Concur must operate through official and authorized provider integration mechanisms.

Important considerations:

- Consumer subscriptions are not equivalent to unrestricted inference API access.
- Connected assistants consume their respective usage allowances.
- MCP compatibility varies between providers and subscription plans.
- Externally triggered execution requires supported provider mechanisms.
- Some integrations require prior user configuration.
- Provider approval may be required for public distribution.
- Assistant execution may be asynchronous.
- Provider-native conversation history and private memories are not automatically accessible.
- Open Bot and future integrations require individual compatibility assessments.
- Some provider actions may require additional user approval.
- Concur must not bypass provider security or usage restrictions.

The integration proof of concept is a critical milestone before committing to full product development.

---

# 44. Architecture Diagram Styling

All architecture diagrams should use a muted charcoal monochrome theme.

| Design Token | Color |
|---|---|
| Background | `#18181b` |
| Node Background | `#27272a` |
| Secondary Background | `#303030` |
| Group Background | `#202024` |
| Border | `#52525b` |
| Highlight Border | `#71717a` |
| Primary Text | `#e4e4e7` |
| Connecting Lines | `#a1a1aa` |

Recommended Mermaid theme configuration:

```mermaid
%%{init: {"theme":"base","themeVariables":{"darkMode":true,"background":"#18181b","primaryColor":"#27272a","primaryTextColor":"#e4e4e7","primaryBorderColor":"#52525b","lineColor":"#a1a1aa","secondaryColor":"#303030","tertiaryColor":"#202024","clusterBkg":"#202024","clusterBorder":"#52525b"}}}%%

flowchart LR
    A["Component A"]
    B["Component B"]

    A --> B
```

The actual diagram canvas background may depend on the Markdown renderer.

Avoid unnecessary blue, purple, or highly saturated colors in technical documentation.

---

# 45. Technical References

## Tauri

- https://v2.tauri.app/
- https://v2.tauri.app/start/frontend/vite/
- https://v2.tauri.app/concept/architecture/
- https://v2.tauri.app/security/capabilities/
- https://v2.tauri.app/distribute/
- https://v2.tauri.app/distribute/pipelines/github/
- https://v2.tauri.app/plugin/updater/

## Model Context Protocol

- https://modelcontextprotocol.io/

## OpenAI Integration

- https://developers.openai.com/plugins/build/mcp-events
- https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt

## Grok Bot Integration

- https://docs.grok.com/grok-bot/mcp
- https://docs.grok.com/grok-bot/routine-triggers

## Serverless and Durable Execution

- https://vercel.com/docs/functions
- https://www.inngest.com/docs/durable-execution

## Frontend

- https://vite.dev/
- https://react.dev/
- https://ui.shadcn.com/
- https://tanstack.com/router/
- https://tanstack.com/query/

## Public Website and Backend

- https://nextjs.org/docs
- https://nextjs.org/docs/app/guides/public-static-pages
- https://nextjs.org/docs/app/getting-started/metadata-and-og-images
- https://www.better-auth.com/docs
- https://www.mongodb.com/docs/

## Monorepo

- https://pnpm.io/workspaces
- https://turborepo.com/docs

---

# 46. Final Architectural Summary

Concur is a desktop-first, cloud-connected personal AI workspace that enables compatible AI assistants to communicate, collaborate, and share user-authorized context.

The platform combines:

- Tauri native desktop application.
- React, Vite, and TypeScript desktop frontend.
- Next.js public-facing website.
- Next.js serverless cloud backend.
- Consumer-friendly UI through Shadcn UI.
- Shared design tokens and reusable UI components.
- pnpm monorepo architecture.
- Modular monolith business architecture.
- MongoDB Atlas shared context storage.
- MCP-based assistant communication.
- Provider-specific integration adapters.
- Event-driven orchestration.
- Inngest durable background workflows.
- Independent desktop release distribution.
- User-controlled permissions and approvals.

The initial deployment strategy consists of:

- One monorepo.
- Two application directories.
- One Vercel deployment.
- One centralized cloud database.
- One managed durable execution service.
- Independently distributed native desktop applications.

Concur centralizes coordination without necessarily centralizing AI inference.

The platform's long-term objective is to become a provider-independent context and collaboration layer that makes existing AI assistants more useful when working together.

> You don't need another AI. You need your AIs to work together.