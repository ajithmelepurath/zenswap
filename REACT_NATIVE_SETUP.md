# ZenSwap React Native Mobile App Setup

## Prerequisites

1. **Node.js** (already installed)
2. **Expo CLI** - Easiest way to build React Native apps
3. **Expo Go app** on your phone (for testing)

## Step 1: Install Expo CLI

```bash
npm install -g expo-cli
```

## Step 2: Create React Native App

```bash
# Navigate to parent directory
cd c:\Users\ajith\CascadeProjects

# Create new Expo app
npx create-expo-app zenswap-mobile

# Navigate into the project
cd zenswap-mobile
```

## Step 3: Install Dependencies

```bash
npm install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/stack
npm install react-native-screens react-native-safe-area-context
npm install axios
npm install @expo/vector-icons
```

## Step 4: Project Structure

```
zenswap-mobile/
├── App.js                 # Main entry point
├── app.json              # Expo configuration
├── package.json
├── src/
│   ├── screens/
│   │   ├── HomeScreen.js
│   │   ├── LoginScreen.js
│   │   ├── SignupScreen.js
│   │   ├── ListingDetailScreen.js
│   │   └── CreateListingScreen.js
│   ├── components/
│   │   ├── ListingCard.js
│   │   ├── CategoryChip.js
│   │   └── SearchBar.js
│   ├── navigation/
│   │   └── AppNavigator.js
│   ├── services/
│   │   └── api.js
│   ├── styles/
│   │   └── theme.js
│   └── utils/
│       └── helpers.js
```

## Step 5: Run the App

```bash
# Start Expo development server
npm start

# Or use specific platform
npm run android  # For Android
npm run ios      # For iOS (Mac only)
```

## Step 6: Test on Your Phone

1. Install **Expo Go** from Play Store (Android) or App Store (iOS)
2. Scan the QR code shown in terminal
3. App will load on your phone

## Step 7: Build for Production

```bash
# Build APK for Android
eas build --platform android

# Build for iOS (requires Apple Developer account)
eas build --platform ios
```

## Next Steps

I'll create the following files for you:
1. Main App.js with navigation
2. All screen components
3. API service to connect to your existing backend
4. Reusable UI components
5. Theme/styling configuration

Your existing Express backend will continue to work - the mobile app will just be a new frontend!
