# CHTK Gaming App Design Guidelines

## Authentication & User Profile
**Auth Required** - Social/community features necessitate user accounts
- Implement SSO: Apple Sign-In (iOS) + Google Sign-In
- Mock auth flow with local state persistence
- Include login/signup screens with privacy policy/terms links
- Profile screen includes:
  - Gaming-themed avatar selector (generate 5 preset avatars with esports/gaming aesthetic)
  - Display name + gamer tag
  - Preferences: notifications, stream quality, theme
- Account settings nested under More tab
  - Log out (with confirmation)
  - Delete account (double confirmation)

## Navigation Architecture
**Tab Navigation** (5 tabs)
1. **Home** - Live streams & featured content
2. **Creators** - Creator directory
3. **Merch** - Shop/store
4. **Podcasts** - Audio content
5. **More** - Community (Discord, Partners, Family Tree, Settings)

## Screen Specifications

### Home Screen
- **Purpose**: Showcase live streams & featured content
- **Header**: Transparent with CHTK logo left, notifications icon right
- **Layout**: Scrollable root view
  - Featured live stream card (large video preview)
  - "Live Now" horizontal scroll
  - "Upcoming Streams" section
  - Quick access to Discord/socials
- **Safe area**: Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### Creators Screen
- **Purpose**: Browse CHTK creators
- **Header**: Transparent with search bar
- **Layout**: Scrollable list
  - Grid of creator cards (avatar, name, specialty, follow button)
  - Tap card → Creator detail page (modal stack)
- **Safe area**: Top: headerHeight + searchBarHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### Merch Screen
- **Purpose**: Browse/purchase merchandise
- **Header**: Default navigation with cart icon right
- **Layout**: Scrollable grid
  - Product cards (image, name, price, quick-add)
  - Category filters at top
- **Safe area**: Top: Spacing.xl, Bottom: tabBarHeight + Spacing.xl

### Podcasts Screen
- **Purpose**: Listen to CHTK podcasts
- **Header**: Default navigation
- **Layout**: Scrollable list
  - Podcast episode cards with play button, title, duration, description
  - Mini player fixed at bottom when episode playing
- **Safe area**: Top: Spacing.xl, Bottom: tabBarHeight + miniPlayerHeight + Spacing.xl (when playing)

### More Screen
- **Purpose**: Additional features & settings
- **Header**: Default navigation
- **Layout**: Scrollable list with sections:
  - Discord (link card with icon)
  - Partners (opens Partners page)
  - Family Tree (opens Family Tree visualization)
  - Settings
  - About
- **Safe area**: Standard tab screen insets

### Partners Page (Modal)
- **Purpose**: Display sponsors
- **Header**: Close button left, "Partners" title
- **Layout**: Scrollable vertical list
  - Partner cards: DUBBY energy, Cinch gaming, Razor
  - Each card: logo, description, "Visit Website" CTA
- **Safe area**: Top: headerHeight + Spacing.xl, Bottom: insets.bottom + Spacing.xl

### Family Tree Page (Modal)
- **Purpose**: Visualize CHTK organization structure
- **Header**: Close button left, "Family Tree" title
- **Layout**: Interactive tree diagram (pan/zoom enabled)
  - Node cards with member info
- **Safe area**: Top: headerHeight + Spacing.xl, Bottom: insets.bottom + Spacing.xl

### Discord Page (Modal)
- **Purpose**: Discord community access
- **Header**: Close button left, "Discord" title
- **Layout**: Scrollable content
  - Discord server info card
  - "Join Server" CTA button
  - Social links table (Discord, Twitter, Instagram, YouTube)
- **Safe area**: Top: headerHeight + Spacing.xl, Bottom: insets.bottom + Spacing.xl

## Design System

### Color Palette (Gaming/Esports Theme)
- **Primary**: Electric purple (#8B5CF6) - CTAs, active states
- **Secondary**: Cyan accent (#06B6D4) - highlights, live indicators
- **Background**: Deep navy (#0F172A)
- **Surface**: Dark slate (#1E293B)
- **Text Primary**: White (#FFFFFF)
- **Text Secondary**: Light gray (#94A3B8)
- **Success**: Green (#10B981) - live badges
- **Error**: Red (#EF4444)

### Typography
- **Headers**: Bold, uppercase for section titles
- **Body**: Medium weight, high contrast for readability
- **Accents**: Subtle glow effect on live/active elements

### Visual Design
- Use **Feather icons** from @expo/vector-icons
- **Live stream cards**: Gradient overlays on video thumbnails
- **Creator avatars**: Circular with colored rings indicating status
- **Floating action buttons**: Subtle drop shadow (shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.10, shadowRadius: 2)
- **Interactive feedback**: All touchables have pressed state (opacity 0.7 or slight scale)
- **Cards**: Rounded corners (12-16px), subtle borders, dark backgrounds

### Required Assets
1. **CHTK Logo** (primary wordmark)
2. **Gaming Avatar Set** (5 preset avatars: cyberpunk warrior, esports player, retro gamer, streamer, pro)
3. **Partner Logos**: DUBBY energy, Cinch gaming, Razor
4. **Placeholder Stream Thumbnails** (3 gaming scenes)
5. **Social Icons**: Discord, Twitter, Instagram, YouTube (if not using Feather)

### Accessibility
- Minimum touch targets: 44x44pt
- High contrast text (4.5:1 ratio minimum)
- Video players include captions toggle
- Screen reader labels for all interactive elements