# ZenSwap - Quick Start Guide

## 🚀 Start the Application

```bash
# Install dependencies (if not already done)
npm install

# Start the server
npm start

# Or start with auto-reload for development
npm run dev
```

Server will run at: **http://localhost:3000**

---

## 🧪 Quick API Tests

### 1. Health Check
```bash
curl http://localhost:3000/api/health
```

### 2. Sign Up
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"test123\"}"
```

### 3. Login (save cookies)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d "{\"email\":\"test@example.com\",\"password\":\"test123\"}"
```

### 4. Get All Users
```bash
curl http://localhost:3000/api/users
```

### 5. Create Listing (requires login)
```bash
curl -X POST http://localhost:3000/api/listings \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d "{\"type\":\"sell\",\"title\":\"Test Item\",\"price\":100,\"category\":\"Electronics\"}"
```

### 6. Get All Listings
```bash
curl http://localhost:3000/api/listings
```

### 7. Search Listings
```bash
curl "http://localhost:3000/api/listings?type=sell&category=Electronics"
```

---

## 📊 Run Automated Tests

```bash
node test-api.js
```

This will test all 14+ endpoints automatically and show results.

---

## 📮 Import to Postman

1. Open Postman
2. Click **Import**
3. Select `ZenSwap.postman_collection.json`
4. Set environment variable: `base_url = http://localhost:3000`
5. Run requests in order (Signup → Login → Create Listing → etc.)

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `server.js` | Main Express server |
| `storage.js` | Data persistence layer |
| `package.json` | Dependencies |
| `README.md` | Full documentation |
| `API_TESTING.md` | API testing guide |
| `PROJECT_REVIEW_30_PERCENT.md` | 30% review documentation |
| `test-api.js` | Automated test script |
| `ZenSwap.postman_collection.json` | Postman collection |

---

## 🌐 Access the Web Interface

1. Start the server: `npm start`
2. Open browser: `http://localhost:3000`
3. You'll be redirected to login page
4. Click "Sign up" to create an account
5. After signup, you'll be logged in automatically

---

## 📋 30% Completion Checklist

### ✅ Infrastructure (10%)
- [x] Express.js backend setup
- [x] JSON file storage
- [x] SQLite schema ready
- [x] Environment configuration
- [x] Git repository ready

### ✅ Core Backend (15%)
- [x] User Authentication (Signup, Login, Logout)
- [x] User CRUD APIs (Create, Read, Update, Delete)
- [x] 3 Database entities (Users, Listings, Offers)
- [x] Listings CRUD APIs
- [x] Offers API
- [x] File upload

### ✅ Integration (5%)
- [x] Postman collection
- [x] API documentation
- [x] JSON responses
- [x] Frontend pages
- [x] Test script

---

## 🎯 Quick Demo Flow

1. **Start Server**
   ```bash
   npm start
   ```

2. **Open Browser**
   - Go to `http://localhost:3000`
   - Sign up with email/password

3. **Test APIs**
   ```bash
   node test-api.js
   ```

4. **View Documentation**
   - `README.md` - Complete guide
   - `API_TESTING.md` - API reference
   - `PROJECT_REVIEW_30_PERCENT.md` - Review doc

---

## 💡 Tips

- **Session cookies** are stored in memory (cleared on restart)
- **Data files** are in `data/` directory (users.json, listings.json, offers.json)
- **Uploaded files** go to `uploads/` directory
- **Port 3000** is default (change in server.js or use PORT env variable)

---

## 🆘 Troubleshooting

**Server won't start?**
- Check if port 3000 is available
- Run `npm install` first

**API returns 401?**
- Make sure you're logged in
- Check session cookie is being sent

**Can't create listing?**
- Login required for creating listings
- Check request body has required fields (type, title)

---

## 📞 Need Help?

Check these files:
1. `README.md` - Full documentation
2. `API_TESTING.md` - API examples
3. `PROJECT_REVIEW_30_PERCENT.md` - Complete review

---

**Ready for your 30% project review! 🎉**
