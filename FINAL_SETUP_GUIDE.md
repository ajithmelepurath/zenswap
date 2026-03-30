# 🎯 ZenSwap - Final Setup Guide

## Current Status Summary

### ✅ What's Complete:
1. React Native mobile app created
2. MongoDB Atlas configured
3. All models created (User, Listing, Offer)
4. Server updated to use MongoDB
5. Image upload feature added
6. Favorites feature added
7. Demo data seeded

### ❌ Current Problem:
- Server starts but crashes immediately
- Mobile app can't connect to backend
- Login/signup not working

---

## 🔍 Root Cause Analysis

The server is crashing because it's still trying to use the old `storage` module in some places, or there's a syntax error preventing it from staying alive.

---

## 🚀 Solution: Complete Server Restart

### Step 1: Verify .env File is Correct

Open `c:\Users\ajith\CascadeProjects\windsurf-project\.env` and verify it contains:

```
PORT=3006
NODE_ENV=development
SESSION_SECRET=zenswap_secret_key_change_in_production
MONGODB_URI=mongodb+srv://ajithdb:zenswap123@cluster0.sxurauj.mongodb.net/zenswap?retryWrites=true&w=majority&appName=Cluster0
MAX_FILE_SIZE=5242880
MAX_FILES=6
```

### Step 2: Test MongoDB Connection

```powershell
cd c:\Users\ajith\CascadeProjects\windsurf-project
node -e "require('dotenv').config(); const mongoose = require('mongoose'); mongoose.connect(process.env.MONGODB_URI).then(() => { console.log('MongoDB OK'); process.exit(0); }).catch(err => { console.error('MongoDB Error:', err.message); process.exit(1); });"
```

Should print: "MongoDB OK"

### Step 3: Start Server with Verbose Logging

```powershell
cd c:\Users\ajith\CascadeProjects\windsurf-project
$env:PORT=3006
$env:DEBUG=*
node server.js
```

Watch for error messages.

### Step 4: Test API Endpoints

Once server is running, test in browser:
- http://localhost:3006/api/health
- http://10.53.241.208:3006/api/health

Both should return: `{"ok":true,"app":"ZenSwap"}`

### Step 5: Test from Mobile

Update mobile app and reload:
1. Shake phone → Reload
2. Try signup with new account
3. Should work!

---

## 🆘 Emergency Fallback: Use Original File Storage

If MongoDB continues to fail, we can revert to the original working file-based storage:

1. Restore original server.js from git
2. Use file storage (was working before)
3. Get app functional first
4. Migrate to MongoDB later

---

## 📱 Mobile App Configuration

Current settings in `zenswap-mobile/src/services/api.js`:
```javascript
const API_BASE_URL = 'http://10.53.241.208:3006/api';
```

### If using different network:
- Run `ipconfig` to get current IP
- Update API_BASE_URL
- Reload mobile app

---

## 🎯 Recommended Next Steps:

### Option A: Debug Current Setup (15-30 min)
1. Find the exact error causing server crash
2. Fix the error
3. Test login

### Option B: Revert to File Storage (5 min)
1. Use original working server.js
2. Get app functional
3. Migrate to MongoDB later when stable

### Option C: Simplify Everything (10 min)
1. Create minimal server with just auth
2. Test that works
3. Add features incrementally

---

## Which option do you prefer?

Type:
- **"A"** - Debug current MongoDB setup
- **"B"** - Revert to file storage (get it working first)
- **"C"** - Start with minimal server

Let me know and I'll help you get the app working! 🚀
