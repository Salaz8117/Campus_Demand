# Campus Menu Lab --- Google AI Studio Master Prompt

Act as a senior full-stack engineer, creative developer, Three.js
specialist, product designer, and UI/UX architect.

I am providing an existing HTML prototype called **Campus Menu Lab**.
Transform it into a polished, responsive, modern food-tech web
application while preserving and improving the existing application's
functionality.

Do not simply create a landing page mockup. Build a working website with
a complete product experience.

## 1. Product context

Campus Menu Lab is a student-driven food demand intelligence and
restaurant menu experimentation platform.

Its purpose is to:

1.  Identify food demand that existing menus may not satisfy.
2.  Collect structured student preferences, price expectations, and
    unmet food requirements.
3.  Aggregate demand into dish-specific opportunity clusters.
4.  Help restaurant partners experiment with student-oriented menu
    items.
5.  Allow Swiggy business teams to evaluate demand, experiments, and
    potential incremental orders.
6.  Give campus administrators a way to monitor research evidence and
    pilot performance.

The initial pilot concept is based around DIT University. This is a
prototype for Swiggy Food for Thought 2.0. Do not imply official Swiggy
endorsement.

## 2. Inspect the uploaded HTML first

Before writing code, inspect the entire uploaded HTML file and
understand its:

-   JavaScript functions and data structures.
-   Navigation and role-switching system.
-   Student dashboard.
-   Restaurant partner dashboard.
-   Swiggy business dashboard.
-   Campus administrator dashboard.
-   Demand submission and clustering.
-   Opportunity scoring.
-   Experiment creation and tracking.
-   Analytics and economics calculator.
-   Evidence register.
-   localStorage persistence.
-   JSON export/import functionality.
-   Synthetic demonstration data.

Treat the uploaded HTML as the functional source of truth.

Important: - Preserve existing working features. - Do not delete
functionality simply to make the UI look cleaner. - Do not replace
functioning interactions with static illustrations. - Fix existing bugs
where necessary. - Do not fabricate research findings or real
transaction data. - Clearly label simulated data and synthetic
experiment results. - Do not claim that Swiggy APIs, restaurant systems,
or live student databases are connected.

## 3. Technology stack

Build a modern application using:

-   React
-   TypeScript
-   Vite
-   Tailwind CSS
-   Three.js
-   React Three Fiber
-   @react-three/drei
-   Framer Motion
-   GSAP with ScrollTrigger, where appropriate
-   Lucide React icons

Use a clean component-based architecture. Separate the landing page,
navigation, shared components, four role dashboards, data/state
management, and 3D visual components.

If the environment does not support a particular dependency, use a
compatible alternative rather than abandoning the implementation.

## 4. Design direction

Create an exceptional, premium food-tech aesthetic.

Visual inspiration: Stripe, Linear, Vercel, Framer, Apple product
websites, and modern data intelligence platforms.

Design personality: - Premium, minimal, innovative, editorial,
technology-forward, clean, and confident.

Colour palette: - Primary orange: `#F36B24` - Deep charcoal: `#14171D` -
Warm off-white: `#F7F7F5` - Pure white: `#FFFFFF` - Muted grey:
`#737B87` - Subtle orange gradients - Soft green for validated/success
states

Use large expressive typography, generous whitespace, subtle borders,
beautiful card layouts, soft shadows, smooth hover interactions,
restrained gradients, and consistent spacing.

Avoid generic AI-generated dashboard aesthetics, excessive
glassmorphism, too many gradients, random floating shapes, unnecessary
animations, excessive rounded cards, and emoji as primary interface
icons.

The website should feel like a real early-stage technology startup.

## 5. Immersive Three.js hero experience

This is a major visual requirement.

Create a sophisticated 3D hero scene using actual Three.js geometry and
materials with React Three Fiber.

Concept: **The Campus Food Intelligence Network.**

The hero should feature a floating, stylised 3D ecosystem
representing: - A central glowing food-discovery sphere or abstract food
object. - Floating food-related objects such as a bowl, burger, coffee
cup, and meal container. - Small interconnected nodes representing
student demand. - Thin glowing network connections. - Data particles
travelling between nodes. - Subtle orange and white lighting. - A dark
charcoal or warm neutral environment.

The scene should visually communicate:

**STUDENT DEMAND → DEMAND INTELLIGENCE → RESTAURANT EXPERIMENTS →
VERIFIED ORDERS**

3D requirements: - Use actual Three.js geometry and materials. - Use
React Three Fiber for scene composition. - Use Drei helpers where
useful. - Use realistic lighting, shadows, and material depth. - Add
subtle object rotation and floating animations. - Add gentle mouse-based
parallax. - Add smooth camera movement. - Ensure the scene is attractive
without overwhelming the text.

Do not use a static image pretending to be a 3D experience.

### Scroll-driven 3D animation

Create an immersive scroll experience using GSAP ScrollTrigger or Drei's
ScrollControls.

As the user scrolls:

1.  **Hero:** the central food-intelligence object appears.
2.  **Student demand:** smaller nodes emerge around the central object.
3.  **Intelligence:** glowing connections form between the nodes.
4.  **Restaurant experiments:** the camera moves closer and the network
    transforms into an experimental ecosystem.
5.  **Order validation:** the nodes connect into a complete network.
6.  **Final section:** the camera pulls back and reveals the complete
    ecosystem.

Requirements: - Smooth camera transitions. - Scroll-synchronised object
movement. - Progressive reveal of 3D elements. - Smooth section
transitions. - No abrupt animation jumps. - No excessive scroll
hijacking. - Support normal browser scrolling. - Respect
`prefers-reduced-motion`.

The animation must remain performant on average laptops and mobile
devices. Use a simplified mobile scene when necessary.

## 6. Website structure

### A. Landing page

Navigation: - Logo: Campus Menu Lab - Product - How it works - For
students - For restaurants - For Swiggy - Pilot - Launch App

Hero:

**Headline:**\
"Turn Campus Cravings Into Real Opportunities."

**Subheading:**\
"A student-powered food intelligence platform connecting unmet campus
demand with restaurant innovation and measurable business outcomes."

Primary CTA: **Explore the Platform**\
Secondary CTA: **See How It Works**

Include an immersive Three.js hero, animated network connections, a
scroll indicator, and subtle motion and visual depth.

### B. Problem section

Headline: **"Students know what they want. Existing menus don't always
know."**

Show three problems:

1.  **Unmet demand:** Students struggle to find specific meals at
    suitable prices.
2.  **Fragmented signals:** Individual preferences are scattered and
    difficult for restaurants to interpret.
3.  **Unvalidated opportunities:** Restaurants cannot confidently
    identify which new menu items are worth testing.

Use elegant visual cards and subtle animations.

### C. How it works

Show a four-stage process:

1.  **Capture Demand:** Students submit specific food requirements,
    preferred budgets, meal periods, and unmet needs.
2.  **Discover Opportunities:** The system groups dish-specific demand
    and estimates menu gaps.
3.  **Run Experiments:** Restaurant partners create limited menu
    experiments using demand signals.
4.  **Measure Outcomes:** Business teams evaluate conversion, repeat
    behaviour, contribution, and potential incremental orders.

Connect the four stages with an animated visual flow.

### D. Platform features

Create dedicated sections for: - Student Demand Intelligence -
Dish-Specific Demand Clusters - Menu Gap Detection - Restaurant
Experiment Builder - Business Economics Dashboard - Campus Pilot
Evidence Tracker

### E. Stakeholder section

Create four visually distinct stakeholder cards:

-   **Student:** "Make your food preferences count."
-   **Restaurant:** "Discover what students actually want to buy."
-   **Swiggy:** "Turn demand signals into measurable business
    opportunities."
-   **Campus Administrator:** "Monitor pilot quality, research, and
    outcomes."

### F. Final CTA

Headline: **"Build better campus food experiences through real
demand."**

Button: **Launch Campus Menu Lab**

Footer: Campus Menu Lab · Swiggy Food for Thought 2.0 · DIT University
Pilot Concept.

Do not imply official Swiggy endorsement.

## 7. Application dashboard

The existing application must remain accessible through the Launch App
button.

Build a polished dashboard experience with four role modes.

### Student dashboard

Preserve: - Demand submission. - Food preference inputs. - Budget
selection. - Meal period. - Location/zone. - Fulfilment preference. -
Problem description. - What the student did instead. - Demand feed. -
Opportunity voting. - Activity history.

Improve the visual presentation and mobile usability.

### Restaurant partner dashboard

Preserve: - Opportunity discovery. - Demand cluster details. -
Opportunity scoring. - Menu gap information. - Experiment creation. -
Experiment status. - Experiment analytics.

The experiment creation flow must correctly use the selected
opportunity.

### Swiggy business dashboard

Preserve: - Business overview. - Economics calculator. - Experiment
performance. - Conversion metrics. - Repeat behaviour. - Contribution
estimates. - Experiment comparison and leaderboard.

Clearly differentiate actual inputs from assumptions and simulated
results.

### Campus administrator dashboard

Preserve: - Evidence register. - Research records. - Pilot scorecard. -
Evidence quality. - Pilot progress.

Clearly label unverified evidence.

## 8. Functional requirements

All important interactions must work.

Implement: - Functional navigation. - Role switching. - Form
validation. - Demand submission. - Opportunity voting. - Experiment
creation. - Dashboard updates. - Analytics recalculation. - Data
persistence. - JSON export/import. - Responsive menus. - Toast
notifications. - Empty states. - Loading states. - Error handling.

Preserve localStorage persistence initially.

Design the data layer so a proper backend can be integrated later.

Do not invent live API credentials or integrations.

## 9. Responsive design

The website must work on desktop, laptop, tablet, and mobile.

On mobile: - Use a simplified 3D scene. - Reduce particle counts. -
Avoid unnecessary heavy effects. - Provide touch-friendly controls. -
Use responsive typography. - Prevent horizontal overflow. - Keep
dashboards usable.

## 10. Performance and accessibility

Implement: - Lazy loading for 3D scenes. - Dynamic imports where
useful. - Optimised geometries and materials. - Limited particle
counts. - Efficient animation loops. - Proper cleanup of Three.js
resources. - Reduced-motion support. - Keyboard-accessible navigation. -
Accessible labels and contrast. - Graceful fallback if WebGL is
unavailable.

Do not let the Three.js hero block the website from loading.

## 11. Content and data integrity

The current application uses synthetic demonstration data.

Maintain clear labels such as: - Synthetic demo data. - Simulated
experiment. - Manually entered, unverified evidence. - Estimated
economics. - Not connected to live Swiggy systems.

Never convert simulated orders into claims of real orders.

Never create fake survey results, restaurant interviews, or verified
student counts.

## 12. Implementation workflow

Work in this order:

1.  Inspect the uploaded HTML and map all existing functionality.
2.  Set up the React/TypeScript architecture and migrate existing
    functionality.
3.  Build the responsive landing page and visual design system.
4.  Implement the Three.js hero scene.
5.  Implement scroll-driven 3D animations and section transitions.
6.  Integrate all four dashboards.
7.  Test every important interaction and fix bugs.
8.  Optimise performance and mobile layouts.

## 13. Acceptance criteria

The project is not complete until: - The website loads successfully. -
The landing page looks professionally designed. - The Three.js scene is
genuinely three-dimensional. - Scroll progress controls the 3D
animation. - All four dashboard roles work. - The original application
features are preserved. - Demand submission works. - Experiment creation
works. - Data persists after refresh. - Export/import works. - Mobile
layouts work. - No fake real-world integrations are claimed. - No
critical console errors remain.

## Final instruction

Do not stop after generating a design preview or a landing page.

Build the actual functioning application.

First inspect the uploaded HTML, then implement the full experience. If
the codebase is too large to migrate in one pass, work incrementally and
preserve the working state between phases.

Prioritise functional correctness first, visual quality second, and
advanced animation third.

The final result should look and feel like a premium, investor-ready
food-tech product demonstration.
