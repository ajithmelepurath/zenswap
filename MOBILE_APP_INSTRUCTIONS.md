# Create ZenSwap React Native Mobile App

## Step-by-Step Instructions

### 1. Navigate to parent directory
```powershell
cd c:\Users\ajith\CascadeProjects
```

### 2. Create Expo app
```powershell
npx create-expo-app@latest zenswap-mobile --template blank
```

### 3. Navigate into the new app
```powershell
cd zenswap-mobile
```

### 4. Install required dependencies
```powershell
npm install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/stack
npm install react-native-screens react-native-safe-area-context
npm install axios
npx expo install expo-status-bar
```

### 5. Copy template files
Copy all files from:
`c:\Users\ajith\CascadeProjects\windsurf-project\mobile-app-template\`

To:
`c:\Users\ajith\CascadeProjects\zenswap-mobile\`

Replace the existing `App.js` file.

### 6. Update API URL
Edit `src/services/api.js` and change the API_BASE_URL:

1. Run `ipconfig` in PowerShell to find your computer's IP address
2. Look for "IPv4 Address" (e.g., 192.168.1.100)
3. Update the URL:
```javascript
const API_BASE_URL = 'http://192.168.1.100:3006/api';
```

### 7. Make sure your backend is running
```powershell
# In the windsurf-project directory
cd c:\Users\ajith\CascadeProjects\windsurf-project
$env:PORT=3006; npm run dev
```

### 8. Start the mobile app
```powershell
# In the zenswap-mobile directory
cd c:\Users\ajith\CascadeProjects\zenswap-mobile
npm start
```

### 9. Test on your phone
1. Install **Expo Go** app from Play Store (Android) or App Store (iOS)
2. Scan the QR code shown in the terminal
3. App will load on your phone!

## Troubleshooting

### Can't connect to backend?
- Make sure both devices are on the same WiFi
- Check Windows Firewall isn't blocking port 3006
- Verify the IP address is correct

### App won't load?
- Try pressing 'r' in the terminal to reload
- Clear cache: `npm start --clear`

### Need to rebuild?
```powershell
rm -r node_modules
npm install
npm start
```

## What's Included

✅ Home screen with product listings
✅ Login & Signup screens
✅ Category filters
✅ Search functionality
✅ Bottom tab navigation
✅ API integration with your Express backend
✅ Modern OLX-style UI

## Next Steps

After the app is running, you can:
1. Create remaining screens (ListingDetail, CreateListing, Profile)
2. Add authentication state management
3. Implement image upload
4. Add push notifications
5. Build APK/IPA for distribution
