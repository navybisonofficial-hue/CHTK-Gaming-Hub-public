# CHTK Gaming App

## Overview

CHTK Gaming is a cross-platform mobile application built with React Native and Expo, designed for a gaming community/esports organization. The app provides a centralized hub for live streams, creator profiles, merchandise, podcasts, and community features like Discord integration and partner showcases.

The application follows a client-server architecture with an Express.js backend and React Native frontend, designed to run on iOS, Android, and web platforms.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

- **Framework**: React Native with Expo SDK 54 (New Architecture enabled)
- **Navigation**: React Navigation v7 with bottom tabs and native stack navigators
  - 6 main tabs: Home, Creators, Merch, Podcasts, Clock In, More
  - Modal screens for Partners, Family Tree, and Discord
- **State Management**: TanStack React Query for server state
- **Animations**: React Native Reanimated for smooth animations
- **Styling**: StyleSheet-based theming with a dark gaming aesthetic (slate/purple color scheme)
- **Path Aliases**: `@/` maps to `./client`, `@shared/` maps to `./shared`

### Backend Architecture

- **Runtime**: Node.js with Express.js
- **Server Entry**: `server/index.ts` compiled with tsx in development, esbuild for production
- **API Pattern**: All routes prefixed with `/api`; clock-in endpoints require staff accounts and administrator roles
- **CORS**: Dynamic origin handling for Replit domains
- **Storage**: Clock-in accounts, sessions, masks, and time records are stored in PostgreSQL

### Data Layer

- **ORM**: Drizzle ORM configured for PostgreSQL (schema in `shared/schema.ts`)
- **Validation**: Zod schemas for runtime type validation
- **Current State**: Gaming content uses mock data in `client/lib/mockData.ts`; clock-in data is stored in PostgreSQL
- **Schema Types**: LiveStream, Creator, MerchProduct, PodcastEpisode, Partner, FamilyMember, SocialLink

### Project Structure

```
client/           # React Native app code
  components/     # Reusable UI components
  screens/        # Tab and modal screens
  navigation/     # Navigator configurations
  hooks/          # Custom React hooks
  lib/            # Utilities and mock data
  constants/      # Theme and design tokens
server/           # Express.js backend
  templates/      # HTML templates for web landing
shared/           # Shared types and schemas
scripts/          # Build scripts
migrations/       # Drizzle migrations (when generated)
```

### Key Design Patterns

- **Theming**: Centralized theme constants with `useTheme` hook supporting light/dark modes
- **Error Handling**: Class-based ErrorBoundary with development-friendly error display
- **Platform Compatibility**: Platform-specific implementations (e.g., `useColorScheme.web.ts`)
- **Safe Areas**: Consistent handling of notches, headers, and tab bars across screens

## External Dependencies

### Third-Party Services (Planned/Mock)

- **Authentication**: Apple Sign-In and Google Sign-In (not yet implemented, mentioned in design guidelines)
- **Discord**: Community integration via external links
- **Streaming Platforms**: Twitch, YouTube, Kick links for live content

### Database

- **PostgreSQL**: Configured via `DATABASE_URL` environment variable
- **Drizzle Kit**: For schema migrations (`npm run db:push`)

### CHTK Time Clock

- The **Clock In** bottom tab supports staff sign-in, clock-in/out, and the configured clock-in choices.
- Admins can create staff accounts, change roles, disable accounts, reset passwords, manage clock-in choices, review all records, and correct timestamps.
- Create the first administrator in the Clock In tab with the `CHTK_ADMIN_SETUP_CODE` secret. Keep it in Replit Secrets; it is separate from the admin's account password.
- New staff accounts must replace their temporary password at first sign-in.
- Apply schema changes to the development database with `npm run db:push`. Replit applies the production schema when the app is published.

### Build & Development

- **Replit Integration**: Custom proxy URLs and domain handling for Replit deployment
- **Metro Bundler**: Expo's packager for React Native
- **esbuild**: Production server bundling

### Key NPM Packages

- `expo-blur`, `expo-glass-effect`: Visual effects for iOS-style blur
- `expo-haptics`: Tactile feedback on user interactions
- `expo-image`: Optimized image loading
- `react-native-gesture-handler`: Touch handling
- `react-native-keyboard-controller`: Keyboard-aware scrolling