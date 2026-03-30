# ZenSwap

A marketplace platform to buy, sell, exchange, and rent items. Built as an MVP with Node.js + Express backend and static HTML/CSS/JS frontend.

## 🚀 Features

### Core Functionality
- ✅ **User Authentication** - Sign up, login, logout with secure password hashing (bcrypt)
- ✅ **User Management** - Complete CRUD operations for user profiles
- ✅ **Listings Management** - Create, read, update, delete marketplace listings
- ✅ **Multiple Listing Types** - Sell, Buy, Exchange, Rent
- ✅ **Advanced Filtering** - Search by type, keyword, location, category, price range, condition
- ✅ **Offers System** - Submit offers and messages to listings
- ✅ **File Uploads** - Upload images for listings (up to 6 images, 5MB each)
- ✅ **Session Management** - Secure session-based authentication

## 🛠️ Tech Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Authentication:** bcryptjs + express-session
- **Storage:** JSON file-based storage (fs-extra)
- **File Upload:** Multer
- **Database Ready:** SQLite schema prepared (better-sqlite3)

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling
- **Vanilla JavaScript** - No framework dependencies

## 📋 Project Structure

```
zenswap/
├── server.js           # Main Express server
├── storage.js          # JSON file storage handler
├── db.js              # SQLite database schema (ready for migration)
├── package.json        # Dependencies and scripts
├── .env.example       # Environment variables template
├── .gitignore         # Git ignore rules
├── README.md          # Project documentation
├── API_TESTING.md     # Comprehensive API testing guide
├── data/              # JSON storage directory
│   ├── users.json     # User data
│   ├── listings.json  # Listings data
│   └── offers.json    # Offers data
├── public/            # Static frontend files
│   ├── index.html     # Main app page
│   ├── login.html     # Login page
│   ├── signup.html    # Signup page
│   └── ...
└── uploads/           # User uploaded files
```

## 🚦 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd zenswap
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start the development server**
```bash
npm run dev
```

5. **Start the production server**
```bash
npm start
```

6. **Open the application**
```
http://localhost:3000
```

## 📡 API Documentation

### Base URL
```
http://localhost:3000
```

### Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/signup` | Create new user account | No |
| POST | `/api/auth/login` | Login with email/password | No |
| GET | `/api/auth/me` | Get current user info | No |
| POST | `/api/auth/logout` | Logout current user | No |

### User CRUD Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/users` | Get all users | No |
| GET | `/api/users/:id` | Get user by ID | No |
| PUT | `/api/users/:id` | Update user profile | Yes (own profile) |
| DELETE | `/api/users/:id` | Delete user account | Yes (own profile) |

### Listing Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/listings` | Create new listing | Yes |
| GET | `/api/listings` | Get all listings (with filters) | No |
| PATCH | `/api/listings/:id` | Update listing | No |
| DELETE | `/api/listings/:id` | Delete listing | No |

### Offer Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/listings/:id/offers` | Create offer for listing | Yes |
| GET | `/api/listings/:id/offers` | Get offers for listing | No |

### Upload Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/uploads` | Upload files (images) | Yes |

### Health Check

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/health` | API health status | No |

## 🔍 API Query Parameters

### Listings Filters (`GET /api/listings`)
- `type` - Filter by type (sell, buy, exchange, rent)
- `q` - Search query (title, description, tags)
- `location` - Filter by location
- `category` - Filter by category
- `tags` - Filter by tags
- `priceMin` - Minimum price
- `priceMax` - Maximum price
- `condition` - Filter by condition
- `status` - Filter by status (active, sold, etc.)

**Example:**
```
GET /api/listings?type=sell&category=Electronics&priceMax=1000
```

## 🗄️ Database Schema

### Users
- `id` - Unique identifier
- `name` - User's full name
- `email` - Email address (unique)
- `passwordHash` - Hashed password
- `createdAt` - Account creation timestamp

### Listings
- `id` - Unique identifier
- `type` - Listing type (sell/buy/exchange/rent)
- `title` - Listing title
- `description` - Detailed description
- `price` - Price (if applicable)
- `currency` - Currency code (default: USD)
- `location` - Item location
- `condition` - Item condition
- `images` - Array of image URLs
- `owner` - Owner information (id, name, email, phone)
- `availability` - Availability dates (for rentals)
- `exchangeDesired` - Desired exchange item
- `status` - Listing status (active/sold/etc.)
- `category` - Item category
- `tags` - Searchable tags
- `createdAt` - Creation timestamp

### Offers
- `id` - Unique identifier
- `listingId` - Associated listing ID
- `type` - Offer type (message/counter)
- `message` - Offer message
- `price` - Offered price
- `from` - Sender information (id, name, email)
- `createdAt` - Creation timestamp

## 🧪 Testing the API

For comprehensive API testing instructions, see [API_TESTING.md](./API_TESTING.md)

### Quick Test with cURL

**1. Sign Up**
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"test123"}'
```

**2. Login**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"test@example.com","password":"test123"}'
```

**3. Create Listing**
```bash
curl -X POST http://localhost:3000/api/listings \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"type":"sell","title":"Test Item","price":100}'
```

**4. Get All Listings**
```bash
curl http://localhost:3000/api/listings
```

## 📦 Dependencies

### Production
- `express` - Web framework
- `express-session` - Session middleware
- `bcryptjs` - Password hashing
- `fs-extra` - Enhanced file system operations
- `multer` - File upload handling
- `better-sqlite3` - SQLite database (ready for migration)
- `dotenv` - Environment variable management

### Development
- `nodemon` - Auto-restart on file changes

## 🔐 Security Features

- ✅ Password hashing with bcrypt (10 rounds)
- ✅ Session-based authentication
- ✅ CSRF protection ready
- ✅ Input validation
- ✅ SQL injection prevention (when using SQLite)
- ✅ File upload size limits (5MB per file)
- ✅ Secure session cookies

## 🎯 Project Completion Status (30% Review)

### ✅ Project Setup (Infrastructure – 10%)
- [x] Project structure established with Express.js
- [x] JSON file-based storage implemented
- [x] SQLite database schema prepared for migration
- [x] Environment configuration setup (.env.example)
- [x] GitHub repository ready
- [x] package.json with all dependencies
- [x] .gitignore configured

### ✅ Core Backend Modules (15%)
- [x] User Authentication (Sign up, Login, Logout with JWT/Session)
- [x] Complete User CRUD APIs (Create, Read, Update, Delete)
- [x] Database schema with 3 main entities (Users, Listings, Offers)
- [x] Full CRUD APIs for Listings (main functionality)
- [x] Offers API for user interactions
- [x] File upload functionality

### ✅ Partial Integration (5%)
- [x] All APIs return structured JSON responses
- [x] Comprehensive API testing documentation (API_TESTING.md)
- [x] Ready for Postman/Swagger testing
- [x] Frontend HTML pages connected to backend
- [x] Session-based authentication working

## 🚀 Next Steps (Future Development)

1. **Database Migration**
   - Migrate from JSON storage to SQLite
   - Implement proper database transactions

2. **Enhanced Features**
   - Real-time notifications
   - User ratings and reviews
   - Advanced search with Elasticsearch
   - Payment integration

3. **Frontend Enhancement**
   - Migrate to React/Vue.js
   - Responsive mobile design
   - Progressive Web App (PWA)

4. **DevOps**
   - Docker containerization
   - CI/CD pipeline
   - Production deployment

## 📝 Notes

- Current implementation uses JSON file storage for simplicity
- SQLite schema is ready in `db.js` for easy migration
- Session data is stored in-memory (cleared on server restart)
- For production, use a persistent session store (Redis, MongoDB)
- File uploads are stored locally in `/uploads` directory

## 📄 License

MIT License

## 👥 Contributors

- Your Name - Initial work

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
