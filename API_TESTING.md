# ZenSwap API Testing Guide

This document provides comprehensive API testing examples for the ZenSwap marketplace application.

## Base URL
```
http://localhost:3000
```

## Table of Contents
1. [Health Check](#health-check)
2. [Authentication APIs](#authentication-apis)
3. [User CRUD APIs](#user-crud-apis)
4. [Listing APIs](#listing-apis)
5. [Offer APIs](#offer-apis)
6. [Upload APIs](#upload-apis)

---

## Health Check

### Check API Health
**Endpoint:** `GET /api/health`

**Request:**
```bash
curl http://localhost:3000/api/health
```

**Response:**
```json
{
  "ok": true,
  "app": "ZenSwap",
  "time": "2025-10-01T10:25:35.000Z"
}
```

---

## Authentication APIs

### 1. Sign Up
**Endpoint:** `POST /api/auth/signup`

**Request:**
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "securePassword123"
  }'
```

**Response (201 Created):**
```json
{
  "user": {
    "id": "abc123xyz",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### 2. Login
**Endpoint:** `POST /api/auth/login`

**Request:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "john@example.com",
    "password": "securePassword123"
  }'
```

**Response (200 OK):**
```json
{
  "user": {
    "id": "abc123xyz",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### 3. Get Current User
**Endpoint:** `GET /api/auth/me`

**Request:**
```bash
curl http://localhost:3000/api/auth/me \
  -b cookies.txt
```

**Response:**
```json
{
  "user": {
    "id": "abc123xyz",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### 4. Logout
**Endpoint:** `POST /api/auth/logout`

**Request:**
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -b cookies.txt
```

**Response:**
```json
{
  "ok": true
}
```

---

## User CRUD APIs

### 1. Get All Users
**Endpoint:** `GET /api/users`

**Request:**
```bash
curl http://localhost:3000/api/users
```

**Response:**
```json
[
  {
    "id": "abc123xyz",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2025-10-01T10:00:00.000Z"
  },
  {
    "id": "def456uvw",
    "name": "Jane Smith",
    "email": "jane@example.com",
    "createdAt": "2025-10-01T11:00:00.000Z"
  }
]
```

### 2. Get User by ID
**Endpoint:** `GET /api/users/:id`

**Request:**
```bash
curl http://localhost:3000/api/users/abc123xyz
```

**Response:**
```json
{
  "id": "abc123xyz",
  "name": "John Doe",
  "email": "john@example.com",
  "createdAt": "2025-10-01T10:00:00.000Z"
}
```

### 3. Update User
**Endpoint:** `PUT /api/users/:id`
**Auth Required:** Yes (must be own profile)

**Request:**
```bash
curl -X PUT http://localhost:3000/api/users/abc123xyz \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "John Updated",
    "email": "john.updated@example.com"
  }'
```

**Response:**
```json
{
  "id": "abc123xyz",
  "name": "John Updated",
  "email": "john.updated@example.com",
  "createdAt": "2025-10-01T10:00:00.000Z"
}
```

### 4. Delete User
**Endpoint:** `DELETE /api/users/:id`
**Auth Required:** Yes (must be own profile)

**Request:**
```bash
curl -X DELETE http://localhost:3000/api/users/abc123xyz \
  -b cookies.txt
```

**Response:**
```json
{
  "ok": true,
  "message": "User deleted successfully"
}
```

---

## Listing APIs

### 1. Create Listing
**Endpoint:** `POST /api/listings`
**Auth Required:** Yes

**Request (Sell):**
```bash
curl -X POST http://localhost:3000/api/listings \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "type": "sell",
    "title": "iPhone 14 Pro Max",
    "description": "Brand new, sealed box",
    "price": 1099,
    "currency": "USD",
    "location": "New York, NY",
    "condition": "new",
    "category": "Electronics",
    "tags": "iphone,apple,smartphone",
    "images": ["https://example.com/image1.jpg"]
  }'
```

**Request (Rent):**
```bash
curl -X POST http://localhost:3000/api/listings \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "type": "rent",
    "title": "Camera Equipment - Sony A7III",
    "description": "Professional camera with lenses",
    "price": 50,
    "currency": "USD",
    "location": "Los Angeles, CA",
    "condition": "excellent",
    "category": "Photography",
    "availability": {
      "start": "2025-10-05",
      "end": "2025-12-31"
    }
  }'
```

**Response (201 Created):**
```json
{
  "id": "listing123",
  "type": "sell",
  "title": "iPhone 14 Pro Max",
  "description": "Brand new, sealed box",
  "price": 1099,
  "currency": "USD",
  "location": "New York, NY",
  "condition": "new",
  "images": ["https://example.com/image1.jpg"],
  "owner": {
    "id": "abc123xyz",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": ""
  },
  "availability": null,
  "exchangeDesired": "",
  "status": "active",
  "category": "Electronics",
  "tags": "iphone,apple,smartphone",
  "createdAt": "2025-10-01T10:30:00.000Z"
}
```

### 2. Get All Listings (with filters)
**Endpoint:** `GET /api/listings`

**Query Parameters:**
- `type` - Filter by type (sell, buy, exchange, rent)
- `q` - Search query (searches title, description, tags)
- `location` - Filter by location
- `category` - Filter by category
- `tags` - Filter by tags
- `priceMin` - Minimum price
- `priceMax` - Maximum price
- `condition` - Filter by condition
- `status` - Filter by status

**Request Examples:**
```bash
# Get all listings
curl http://localhost:3000/api/listings

# Filter by type
curl http://localhost:3000/api/listings?type=sell

# Search with query
curl http://localhost:3000/api/listings?q=iphone

# Multiple filters
curl "http://localhost:3000/api/listings?type=sell&category=Electronics&priceMax=1000"
```

**Response:**
```json
[
  {
    "id": "listing123",
    "type": "sell",
    "title": "iPhone 14 Pro Max",
    "description": "Brand new, sealed box",
    "price": 1099,
    "currency": "USD",
    "location": "New York, NY",
    "condition": "new",
    "images": ["https://example.com/image1.jpg"],
    "owner": {
      "id": "abc123xyz",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": ""
    },
    "availability": null,
    "exchangeDesired": "",
    "status": "active",
    "category": "Electronics",
    "tags": "iphone,apple,smartphone",
    "createdAt": "2025-10-01T10:30:00.000Z"
  }
]
```

### 3. Update Listing
**Endpoint:** `PATCH /api/listings/:id`

**Request:**
```bash
curl -X PATCH http://localhost:3000/api/listings/listing123 \
  -H "Content-Type: application/json" \
  -d '{
    "price": 999,
    "status": "sold"
  }'
```

**Response:**
```json
{
  "id": "listing123",
  "type": "sell",
  "title": "iPhone 14 Pro Max",
  "price": 999,
  "status": "sold",
  ...
}
```

### 4. Delete Listing
**Endpoint:** `DELETE /api/listings/:id`

**Request:**
```bash
curl -X DELETE http://localhost:3000/api/listings/listing123
```

**Response:**
```json
{
  "ok": true
}
```

---

## Offer APIs

### 1. Create Offer
**Endpoint:** `POST /api/listings/:id/offers`
**Auth Required:** Yes

**Request:**
```bash
curl -X POST http://localhost:3000/api/listings/listing123/offers \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "type": "counter",
    "message": "Would you accept $950?",
    "price": 950
  }'
```

**Response (201 Created):**
```json
{
  "id": "offer123",
  "listingId": "listing123",
  "type": "counter",
  "message": "Would you accept $950?",
  "price": 950,
  "from": {
    "id": "def456uvw",
    "name": "Jane Smith",
    "email": "jane@example.com"
  },
  "createdAt": "2025-10-01T11:00:00.000Z"
}
```

### 2. Get Offers for Listing
**Endpoint:** `GET /api/listings/:id/offers`

**Request:**
```bash
curl http://localhost:3000/api/listings/listing123/offers
```

**Response:**
```json
[
  {
    "id": "offer123",
    "listingId": "listing123",
    "type": "counter",
    "message": "Would you accept $950?",
    "price": 950,
    "from": {
      "id": "def456uvw",
      "name": "Jane Smith",
      "email": "jane@example.com"
    },
    "createdAt": "2025-10-01T11:00:00.000Z"
  }
]
```

---

## Upload APIs

### Upload Files
**Endpoint:** `POST /api/uploads`
**Auth Required:** Yes
**Content-Type:** multipart/form-data

**Request:**
```bash
curl -X POST http://localhost:3000/api/uploads \
  -b cookies.txt \
  -F "files=@/path/to/image1.jpg" \
  -F "files=@/path/to/image2.jpg"
```

**Response:**
```json
{
  "urls": [
    "/uploads/1696156800000-123456789.jpg",
    "/uploads/1696156800000-987654321.jpg"
  ]
}
```

---

## Postman Collection

### Import to Postman
1. Create a new collection named "ZenSwap API"
2. Add the following environment variables:
   - `base_url`: `http://localhost:3000`
   - `user_id`: (will be set after login)

3. Import each endpoint from this document

### Testing Workflow
1. **Sign Up** → Creates new user and returns session
2. **Login** → Authenticates and stores session cookie
3. **Get Current User** → Verifies authentication
4. **Create Listing** → Creates a new marketplace listing
5. **Get Listings** → Retrieves all listings with filters
6. **Create Offer** → Makes an offer on a listing
7. **Update User** → Updates user profile
8. **Delete User** → Removes user account

---

## Error Responses

### Common Error Codes
- **400 Bad Request** - Invalid input data
- **401 Unauthorized** - Authentication required
- **403 Forbidden** - Insufficient permissions
- **404 Not Found** - Resource not found
- **409 Conflict** - Duplicate resource (e.g., email already exists)
- **500 Internal Server Error** - Server error

### Error Response Format
```json
{
  "error": "Error message description"
}
```

---

## Database Schema

### Users Table
- `id` (TEXT, PRIMARY KEY)
- `name` (TEXT)
- `email` (TEXT, UNIQUE)
- `passwordHash` (TEXT)
- `createdAt` (TEXT)

### Listings Table
- `id` (TEXT, PRIMARY KEY)
- `type` (TEXT) - sell, buy, exchange, rent
- `title` (TEXT)
- `description` (TEXT)
- `price` (REAL)
- `currency` (TEXT)
- `location` (TEXT)
- `condition` (TEXT)
- `images` (JSON Array)
- `owner` (Object with id, name, email, phone)
- `availability` (Object with start, end dates)
- `exchangeDesired` (TEXT)
- `status` (TEXT)
- `category` (TEXT)
- `tags` (TEXT)
- `createdAt` (TEXT)

### Offers Table
- `id` (TEXT, PRIMARY KEY)
- `listingId` (TEXT, FOREIGN KEY)
- `type` (TEXT)
- `message` (TEXT)
- `price` (REAL)
- `from` (Object with id, name, email)
- `createdAt` (TEXT)

---

## Notes
- All timestamps are in ISO 8601 format
- Sessions are stored in-memory (cleared on server restart)
- File uploads are limited to 5MB per file, max 6 files
- All API responses are in JSON format
