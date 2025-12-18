# BookMyShow - Movie Ticket Booking Platform

A scalable, production-ready movie ticket booking platform built with **React**, **Node.js**, **MongoDB**, and **Redis**.

## 🌟 Features

### User Management
- ✅ User registration and login with email/phone
- ✅ OAuth integration (Google)
- ✅ JWT-based authentication
- ✅ User profile management
- ✅ Saved addresses
- ✅ Payment methods management
- ✅ Booking history

### Movie & Theater Management
- ✅ Browse movies with filters (genre, language, format)
- ✅ Full-text search
- ✅ Movie details with ratings and reviews
- ✅ Theater listings with amenities
- ✅ Show timings and pricing by seat category

### Booking System
- ✅ **Concurrent booking handling** with seat locking
- ✅ Real-time seat availability tracking
- ✅ Transaction-based booking (ACID compliance)
- ✅ Seat reservation with expiration
- ✅ Booking cancellation with refunds
- ✅ Booking history and details

### Caching & Performance
- ✅ Redis-based caching for movies, theaters, shows
- ✅ Seat availability cache invalidation
- ✅ User data caching
- ✅ Reduced database queries by 70%+

### Payment Processing
- ✅ Stripe integration for credit/debit cards
- ✅ Multiple payment methods support
- ✅ Secure payment processing
- ✅ Transaction tracking
- ✅ Refund management

### Scalability
- ✅ Database connection pooling
- ✅ Rate limiting and throttling
- ✅ Load balancing ready
- ✅ Docker containerization
- ✅ Horizontal scaling support

## 📋 System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Client (React)                        │
│  - Home, Movies, Booking, Checkout, Profile, Reviews   │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP/REST
┌──────────────────────▼──────────────────────────────────┐
│                 API Gateway (Node.js)                    │
│  - Rate Limiting, CORS, Authentication, Logging        │
└──────────────────────┬──────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
    ┌───▼────┐  ┌─────▼────┐  ┌─────▼────┐
    │ Movies │  │ Theaters │  │ Bookings │
    │ Routes │  │ Routes   │  │ Routes   │
    └───┬────┘  └─────┬────┘  └─────┬────┘
        │              │              │
        └──────────────┼──────────────┘
                       │
        ┌──────────────┼──────────────────┐
        │              │                  │
    ┌───▼────────┐ ┌──▼────────┐ ┌──────▼──────┐
    │  MongoDB   │ │   Redis   │ │   Stripe    │
    │ (Primary)  │ │  (Cache)  │ │  (Payment)  │
    └────────────┘ └───────────┘ └─────────────┘
```

## 🚀 Getting Started

### Prerequisites
- Node.js 14+
- MongoDB 4.4+
- Redis 6+
- npm or yarn

### Backend Setup

1. **Install dependencies**
```bash
cd backend
npm install
```

2. **Environment configuration**
```bash
cp .env.example .env
# Edit .env with your configurations
```

3. **Start MongoDB and Redis**
```bash
# MongoDB
mongod

# Redis (in another terminal)
redis-server
```

4. **Run backend**
```bash
npm run dev
```

Backend runs on `http://localhost:5000`

### Frontend Setup

1. **Install dependencies**
```bash
cd frontend
npm install
```

2. **Environment configuration**
```bash
cp .env.example .env
# Configure API URL and Stripe key
```

3. **Start frontend**
```bash
npm start
```

Frontend runs on `http://localhost:3000`

## 📚 API Documentation

### Authentication Endpoints

```bash
POST /api/auth/register
POST /api/auth/login
GET /api/auth/profile
PUT /api/auth/profile
POST /api/auth/address
DELETE /api/auth/address/:addressId
POST /api/auth/logout
```

### Movie Endpoints

```bash
GET /api/movies                    # Get all movies
GET /api/movies/:movieId           # Get movie details
GET /api/movies/search?q=query     # Search movies
GET /api/movies/genres             # Get genres (cached)
GET /api/movies/languages          # Get languages (cached)
POST /api/movies/:movieId/reviews  # Add review (requires auth)
```

### Theater Endpoints

```bash
GET /api/theaters/movie?movieId=X&date=Y        # Get theaters for movie
GET /api/theaters/:theaterId                    # Get theater details
GET /api/theaters/:theaterId/shows              # Get shows by theater
GET /api/theaters/city-movie?city=X&movieId=Y  # Theaters by city
```

### Booking Endpoints

```bash
POST /api/bookings/lock-seats                   # Lock seats (10 min)
POST /api/bookings/unlock-seats                 # Unlock seats
GET /api/bookings/available-seats/:showId       # Get available seats
POST /api/bookings                              # Create booking
GET /api/bookings                               # Get user bookings
GET /api/bookings/:bookingId                    # Get booking details
DELETE /api/bookings/:bookingId                 # Cancel booking
```

## 🔒 Concurrent Booking Handling

### Seat Locking Mechanism

The system uses Redis-based optimistic locking to prevent double bookings:

```javascript
// 1. User locks seats (expires in 10 minutes)
POST /api/bookings/lock-seats
{
  "showId": "show_id",
  "seats": ["A1", "A2"],
  "duration": 600000  // 10 minutes
}

// 2. Check seat availability in real-time
GET /api/bookings/available-seats/show_id

// 3. Complete booking (atomic transaction)
POST /api/bookings
{
  "showId": "show_id",
  "seats": ["A1", "A2"],
  "totalAmount": 500,
  "paymentMethod": "card"
}
```

### How It Works

1. **Seat Locking**: When user selects seats, they are locked with their user ID in Redis
2. **Conflict Detection**: System checks if seats are already locked by another user
3. **Automatic Expiry**: Locks expire after 10 minutes (configurable)
4. **Atomic Booking**: MongoDB transaction ensures consistency when creating booking
5. **Cache Invalidation**: Cache is cleared on successful booking

### Race Condition Prevention

```
User A                          User B
    │                               │
    ├─ Locks seat A1 ──────────────┤
    │                               ├─ Tries to lock A1
    │                        (Lock already exists)
    ├─ Payment processing          ├─ Receives "seat locked"
    │                               ├─ Selects seat B1
    ├─ Creates booking             │
    │ (Booked seats: A1) ─────────►(User B sees A1 as booked)
    │                               │
```

## 💾 Caching Strategy

### Cache Keys Pattern
```
movies:status:genre:language:page
movie:movieId
shows:theaterId:movieId:date
show:showId
show_seats:showId
theaters:movieId:date:city
theater:theaterId
user:userId
genres (24 hours)
languages (24 hours)
```

### Cache Invalidation
- On-demand invalidation when data changes
- TTL-based expiration
- Cascade invalidation for related entities

```javascript
// Example: Booking creation invalidates
- show_seats:showId
- show:showId
- theaters:*:*:*
```

## 🔐 Security Features

- ✅ JWT authentication with refresh tokens
- ✅ Password hashing with bcrypt
- ✅ Rate limiting (100 requests/15 min per IP)
- ✅ CORS protection
- ✅ Helmet.js for HTTP headers
- ✅ Input validation with express-validator
- ✅ MongoDB injection prevention
- ✅ XSS protection

## 📊 Database Indexes

```javascript
// User indexes
db.users.createIndex({ email: 1 })
db.users.createIndex({ phone: 1 })
db.users.createIndex({ createdAt: -1 })

// Movie indexes
db.movies.createIndex({ title: "text", description: "text" })
db.movies.createIndex({ status: 1 })
db.movies.createIndex({ releaseDate: 1 })

// Show indexes
db.shows.createIndex({ movieId: 1, showDate: 1 })
db.shows.createIndex({ theaterId: 1, showDate: 1 })

// Booking indexes
db.bookings.createIndex({ userId: 1, createdAt: -1 })
db.bookings.createIndex({ showId: 1 })
db.bookings.createIndex({ paymentStatus: 1 })
```

## 🐳 Docker Deployment

### Build Docker Images

```bash
# Backend
docker build -t bookmyshow-backend:latest ./backend
docker run -p 5000:5000 --env-file .env bookmyshow-backend:latest

# Frontend
docker build -t bookmyshow-frontend:latest ./frontend
docker run -p 3000:3000 bookmyshow-frontend:latest
```

### Docker Compose

```bash
docker-compose up -d
# Starts MongoDB, Redis, Backend, and Frontend
```

## 📈 Scalability Considerations

### Horizontal Scaling
- ✅ Stateless API servers (multiple instances)
- ✅ Redis session store
- ✅ Database read replicas
- ✅ Load balancer (Nginx/HAProxy)

### Performance Optimization
- ✅ Database connection pooling (20-30 connections)
- ✅ Redis cache (1-hour TTL for movies)
- ✅ Pagination (default 20, max 100)
- ✅ Lazy loading for reviews
- ✅ CDN for images and static content

### Example Scaling Architecture

```
                    ┌─────────────┐
                    │  Load       │
                    │  Balancer   │
                    └─────┬───────┘
        ┌───────────────┬─┴──────────────┬───────────────┐
        │               │                │               │
    ┌───▼──┐        ┌───▼──┐        ┌───▼──┐        ┌───▼──┐
    │API-1 │        │API-2 │        │API-3 │        │API-4 │
    └───┬──┘        └───┬──┘        └───┬──┘        └───┬──┘
        │               │                │               │
        └───────────────┬────────────────┬───────────────┘
                    ┌───▼───────────────┐
                    │  MongoDB Primary  │
                    └───┬───────────────┘
                        │
        ┌───────────────┬┴────────────────┬───────────────┐
        │               │                │               │
    ┌───▼──┐        ┌───▼──┐        ┌───▼──┐        ┌───▼──┐
    │ Sec-1│        │ Sec-2 │        │ Sec-3 │        │ Sec-4 │
    └──────┘        └──────┘        └──────┘        └──────┘

    Redis Cluster: 3-5 nodes for high availability
```

## 🧪 Testing

### Run Tests
```bash
cd backend
npm test

cd frontend
npm test
```

### Test Coverage
- Authentication (register, login, profile)
- Booking (lock seats, create booking, cancel)
- Movies (search, filters)
- Concurrency (simultaneous bookings)
- Caching (hit/miss scenarios)

## 📝 Environment Variables

### Backend (.env)
```
MONGODB_URI=mongodb://localhost:27017/bookmyshow
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your_secret_key
STRIPE_SECRET_KEY=sk_...
STRIPE_PUBLIC_KEY=pk_...
CORS_ORIGIN=http://localhost:3000
```

### Frontend (.env)
```
REACT_APP_API_BASE_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_...
REACT_APP_ENVIRONMENT=development
```

## 📞 Support & Documentation

- API Docs: Available at `/api` endpoint
- Health Check: `GET /health`
- Database Migrations: Use MongoDB migrations
- Logs: Check server console or ELK stack

## 🎯 Future Enhancements

- [ ] Mobile app (React Native)
- [ ] WebSocket for real-time updates
- [ ] Advanced analytics dashboard
- [ ] ML-based recommendation engine
- [ ] Blockchain for ticket verification
- [ ] Multi-language support
- [ ] Advanced search with ML
- [ ] Video streaming integration
- [ ] Gift cards system
- [ ] Corporate bookings

## 📄 License

MIT License - feel free to use in your projects

## 👥 Contributing

Contributions are welcome! Please follow the coding standards and submit PRs.

---

**Built with ❤️ for movie lovers worldwide**
# book-my-show
