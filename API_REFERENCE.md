# BookMyShow - API Reference

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints (except `/auth/register` and `/auth/login`) require JWT authentication.

**Header:**
```
Authorization: Bearer <token>
```

---

## Auth Endpoints

### 1. Register User
```http
POST /auth/register
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "phone": "+919876543210",
  "password": "password123",
  "confirmPassword": "password123"
}

Response: 201
{
  "success": true,
  "message": "User registered successfully",
  "user": {...},
  "token": "eyJhbGc...",
  "refreshToken": "eyJhbGc..."
}
```

### 2. Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}

Response: 200
{
  "success": true,
  "message": "Login successful",
  "user": {...},
  "token": "eyJhbGc...",
  "refreshToken": "eyJhbGc..."
}
```

### 3. Get Profile
```http
GET /auth/profile
Authorization: Bearer <token>

Response: 200
{
  "success": true,
  "user": {
    "_id": "...",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "phone": "+919876543210",
    "avatar": "url",
    "savedAddresses": [],
    "loyaltyPoints": 0,
    "walletBalance": 0
  }
}
```

### 4. Update Profile
```http
PUT /auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "firstName": "Jonathan",
  "avatar": "new_url",
  "preferences": {
    "notificationEmail": true,
    "notificationSMS": false,
    "language": "en"
  }
}

Response: 200
{
  "success": true,
  "message": "Profile updated",
  "user": {...}
}
```

### 5. Add Saved Address
```http
POST /auth/address
Authorization: Bearer <token>
Content-Type: application/json

{
  "label": "Home",
  "fullName": "John Doe",
  "phone": "+919876543210",
  "address": "123 Main Street",
  "city": "Mumbai",
  "state": "Maharashtra",
  "postalCode": "400001",
  "country": "India",
  "isDefault": true
}

Response: 200
{
  "success": true,
  "message": "Address saved",
  "user": {...}
}
```

---

## Movie Endpoints

### 1. Get All Movies
```http
GET /movies?page=1&limit=20&status=now_showing&genre=Action&language=Hindi

Query Parameters:
- page: number (default: 1)
- limit: number (default: 20, max: 100)
- status: now_showing | upcoming | expired
- genre: Action | Comedy | Drama | Horror | etc
- language: English | Hindi | Tamil | Telugu | etc

Response: 200
{
  "success": true,
  "movies": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8
  }
}
```

### 2. Get Movie by ID
```http
GET /movies/:movieId

Response: 200
{
  "success": true,
  "movie": {
    "_id": "...",
    "title": "Movie Title",
    "description": "...",
    "duration": 120,
    "genre": ["Action"],
    "language": ["Hindi"],
    "format": ["2D", "3D"],
    "releaseDate": "2024-01-15",
    "rating": 8.5,
    "poster": "url",
    "backdrop": "url",
    "trailer": "url",
    "cast": [...],
    "reviews": [...]
  }
}
```

### 3. Search Movies
```http
GET /movies/search?q=Avengers&page=1&limit=20

Query Parameters:
- q: string (min 2 characters)
- page: number
- limit: number

Response: 200
{
  "success": true,
  "movies": [...],
  "pagination": {...}
}
```

### 4. Get Genres
```http
GET /movies/genres

Response: 200
{
  "success": true,
  "genres": ["Action", "Comedy", "Drama", ...]
}
```

### 5. Get Languages
```http
GET /movies/languages

Response: 200
{
  "success": true,
  "languages": ["English", "Hindi", "Tamil", ...]
}
```

### 6. Add Movie Review
```http
POST /movies/:movieId/reviews
Authorization: Bearer <token>
Content-Type: application/json

{
  "rating": 8,
  "comment": "Amazing movie!"
}

Response: 201
{
  "success": true,
  "message": "Review added",
  "movie": {...}
}
```

---

## Theater Endpoints

### 1. Get Theaters by Movie
```http
GET /theaters/movie?movieId=...&date=2024-01-15&city=Mumbai

Response: 200
{
  "success": true,
  "theaters": [
    {
      "_id": "...",
      "name": "Theater Name",
      "address": {...},
      "amenities": ["Parking", "Food Court"],
      "shows": [...]
    }
  ],
  "count": 5
}
```

### 2. Get Theater by ID
```http
GET /theaters/:theaterId

Response: 200
{
  "success": true,
  "theater": {...}
}
```

### 3. Get Shows by Theater
```http
GET /theaters/:theaterId/shows?movieId=...&date=2024-01-15

Response: 200
{
  "success": true,
  "shows": [...],
  "count": 5
}
```

---

## Booking Endpoints

### 1. Lock Seats
```http
POST /bookings/lock-seats
Authorization: Bearer <token>
Content-Type: application/json

{
  "showId": "show_123",
  "seats": ["A1", "A2", "A3"],
  "duration": 600000
}

Response: 200
{
  "success": true,
  "message": "Seats locked successfully",
  "lockId": "seat_lock:show_123:user_456",
  "expiresAt": 1705334400000
}
```

### 2. Unlock Seats
```http
POST /bookings/unlock-seats
Authorization: Bearer <token>
Content-Type: application/json

{
  "showId": "show_123",
  "seats": ["A1", "A2"]
}

Response: 200
{
  "success": true,
  "message": "Seats unlocked successfully"
}
```

### 3. Get Available Seats
```http
GET /bookings/available-seats/:showId

Response: 200
{
  "success": true,
  "seats": [
    {
      "seatId": "A1",
      "row": "A",
      "seatNumber": 1,
      "seatType": "Normal",
      "price": 200,
      "status": "available" | "booked" | "locked"
    }
  ]
}
```

### 4. Create Booking
```http
POST /bookings
Authorization: Bearer <token>
Content-Type: application/json

{
  "movieId": "movie_123",
  "showId": "show_123",
  "theaterId": "theater_123",
  "screenId": "screen_123",
  "seats": ["A1", "A2"],
  "totalAmount": 400,
  "discount": 0,
  "couponCode": "SAVE20",
  "convenienceFee": 20,
  "paymentMethod": "card"
}

Response: 201
{
  "success": true,
  "message": "Booking created successfully",
  "booking": {
    "_id": "...",
    "bookingNumber": "BMS1705334400000",
    "status": "confirmed",
    "paymentStatus": "pending",
    "seats": [...],
    "finalAmount": 420,
    "expiryTime": "2024-01-15T15:30:00Z"
  }
}
```

### 5. Get User Bookings
```http
GET /bookings?page=1&limit=10
Authorization: Bearer <token>

Response: 200
{
  "success": true,
  "bookings": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  }
}
```

### 6. Get Booking Details
```http
GET /bookings/:bookingId
Authorization: Bearer <token>

Response: 200
{
  "success": true,
  "booking": {...}
}
```

### 7. Cancel Booking
```http
DELETE /bookings/:bookingId
Authorization: Bearer <token>
Content-Type: application/json

{
  "cancellationReason": "Personal reasons"
}

Response: 200
{
  "success": true,
  "message": "Booking cancelled successfully",
  "refundAmount": 420
}
```

---

## Error Responses

### 400 - Bad Request
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": ["Field is required", "Invalid email format"]
}
```

### 401 - Unauthorized
```json
{
  "success": false,
  "message": "No authentication token provided"
}
```

### 403 - Forbidden
```json
{
  "success": false,
  "message": "Admin access required"
}
```

### 404 - Not Found
```json
{
  "success": false,
  "message": "Movie not found"
}
```

### 409 - Conflict
```json
{
  "success": false,
  "message": "Seat A1 is already locked by another user"
}
```

### 500 - Internal Server Error
```json
{
  "success": false,
  "message": "Internal Server Error"
}
```

---

## Rate Limits

| Endpoint Type | Limit | Window |
|---|---|---|
| General | 100 | 15 min |
| Login/Register | 5 | 15 min |
| Search | 30 | 1 min |
| Booking | 10 | 1 min |

---

## Status Codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 500 | Internal Server Error |

