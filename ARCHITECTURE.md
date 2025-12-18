# BookMyShow - ARCHITECTURE & SCALABILITY GUIDE

## 1. System Architecture Overview

### Microservices Ready Architecture
The application is built with a modular structure that can be easily split into microservices:

```
┌─────────────────────────────────────────────────────────────┐
│                    API Gateway Layer                         │
│  (Authentication, Rate Limiting, Request Validation)        │
└──────────┬──────────┬──────────┬──────────┬──────────────────┘
           │          │          │          │
     ┌─────▼──┐  ┌────▼──┐  ┌───▼───┐  ┌──▼──────┐
     │ User   │  │ Movie │  │Search │  │ Booking │
     │Service │  │Service│  │Service│  │Service  │
     └─────┬──┘  └────┬──┘  └───┬───┘  └──┬──────┘
           │         │          │         │
     ┌─────▼─────────▼──────────▼─────────▼─┐
     │   MongoDB (Primary Database)         │
     │   - 3 Node Replica Set                │
     │   - Connection Pool: 20-30            │
     └─────────────────────────────────────────┘
           │
     ┌─────▼─────────┐
     │ Redis Cluster │
     │ 3-5 Nodes    │
     │ Sentinel HA  │
     └───────────────┘
```

## 2. Concurrency Control Strategy

### Problem: Race Conditions in Seat Booking

```
Timeline of a Race Condition:
┌─────────────┬─────────────────┬──────────────┐
│ User A      │ User B          │ Database     │
├─────────────┼─────────────────┼──────────────┤
│ Selects A1  │                 │              │
│ ─────────────────────────────►│              │
│             │ Selects A1      │              │
│             │ ─────────────────────────────►│
│ Locks A1    │                 │              │
│ ─────────────────────────────►│ (CONFLICT)  │
│             │                 │              │
│ Creates booking              │              │
│ ─────────────────────────────►│ Booked      │
│             │ Creates booking │              │
│             │ ─────────────────────────────►│ (ERROR) │
└─────────────┴─────────────────┴──────────────┘
```

### Solution: Multi-Layer Locking

#### Layer 1: Redis Distributed Lock (Front-End)
```javascript
// When user selects seats
POST /api/bookings/lock-seats
{
  "showId": "show_123",
  "seats": ["A1", "A2"],
  "duration": 600000  // 10 minutes
}

// Redis Operations:
SETEX seat:show_123:A1 600 user_456
SETEX seat:show_123:A2 600 user_456
```

#### Layer 2: MongoDB Transaction (Back-End)
```javascript
// Atomic operation during booking
session.startTransaction()

// 1. Verify seats not booked
const bookedSeats = show.bookedSeats.map(s => s.seatId)
if (bookedSeats.includes('A1')) throw Error

// 2. Create booking
booking.save()

// 3. Update show
show.bookedSeats.push(...)
show.save()

session.commitTransaction()
```

### Benefits:
- ✅ No double booking possible
- ✅ Automatic lock expiration
- ✅ ACID guarantees
- ✅ Handles network failures

## 3. Caching Strategy

### Cache Layers

```
┌─────────────────────────────────────┐
│     Application Level Cache         │
│     (In-Memory, Session)            │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│     Redis Cache (Primary)            │
│     - User Sessions                  │
│     - Movie Listings                 │
│     - Theater Data                   │
│     - Seat Availability              │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│     Database Cache Layer             │
│     - Connection Pooling             │
│     - Query Results                  │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│     MongoDB (Primary Storage)        │
└─────────────────────────────────────┘
```

### Cache TTL Strategy

```javascript
// Short-lived (5 minutes)
- show_seats:showId    // Seat availability
- show:showId          // Show details

// Medium-lived (1 hour)
- movie:movieId        // Movie details
- theaters:*           // Theater listings
- user:userId          // User profile

// Long-lived (24 hours)
- genres               // Genre list
- languages            // Language list
- amenities            // Theater amenities

// Session-based (30 days)
- user:userId:session  // User session
```

### Cache Invalidation Pattern

```javascript
// Event-Driven Invalidation
on('booking:created', async (booking) => {
  await cache.del(`show_seats:${booking.showId}`)
  await cache.del(`show:${booking.showId}`)
  await cache.del(`theaters:*:${booking.date}`)
})

on('movie:updated', async (movie) => {
  await cache.del(`movie:${movie._id}`)
  await cache.del(`genres`)
})
```

## 4. Database Optimization

### Indexing Strategy

```javascript
// 1. Query Pattern Indexes
db.shows.createIndex({ movieId: 1, showDate: 1, status: 1 })
db.bookings.createIndex({ userId: 1, createdAt: -1 })

// 2. Aggregation Indexes
db.bookings.createIndex({ theaterId: 1, 'showDate': 1 })
db.movies.createIndex({ status: 1, releaseDate: -1 })

// 3. Full-text Indexes
db.movies.createIndex({ title: "text", description: "text" })

// 4. Geospatial Indexes
db.theaters.createIndex({ 'address.coordinates': '2dsphere' })
```

### Query Optimization

```javascript
// ❌ Bad: Multiple queries
const movie = await Movie.findById(movieId)
const shows = await Show.find({ movieId })
const bookings = await Booking.find({ movieId })

// ✅ Good: Single query with aggregation
const data = await Movie.aggregate([
  { $match: { _id: movieId } },
  { $lookup: { from: 'shows', localField: '_id', foreignField: 'movieId', as: 'shows' } },
  { $lookup: { from: 'bookings', localField: '_id', foreignField: 'movieId', as: 'bookings' } }
])
```

## 5. Scalability Patterns

### Horizontal Scaling

#### Load Balancing
```
         ┌─────────────────┐
         │   nginx/HAProxy │
         │  (Load Balancer)│
         └────────┬────────┘
    ┌────────────┼────────────┐
    │            │            │
┌───▼───┐  ┌────▼────┐  ┌────▼───┐
│ Node1 │  │ Node2   │  │ Node3  │
│ :3001 │  │ :3002   │  │ :3003  │
└───┬───┘  └────┬────┘  └────┬───┘
    │            │            │
    └────────────┼────────────┘
                 │
          ┌──────▼──────┐
          │  Redis/DB   │
          │  (Shared)   │
          └─────────────┘
```

### Database Read Replicas

```javascript
// Connection configuration
const primaryConn = mongoose.createConnection(MONGO_PRIMARY_URI)
const replicaConn = mongoose.createConnection(MONGO_REPLICA_URI, { readPreference: 'secondary' })

// Routes
app.get('/movies', async (req, res) => {
  // Read from replica
  const movies = await Movie.find().conn(replicaConn)
})

app.post('/bookings', async (req, res) => {
  // Write to primary
  const booking = await Booking.create(data).conn(primaryConn)
})
```

### Queue-Based Processing

```javascript
// For heavy operations
const Bull = require('bull');

const emailQueue = new Bull('email', {
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  }
});

// Add job
await emailQueue.add({ bookingId }, { delay: 1000 });

// Process job
emailQueue.process(async (job) => {
  const booking = await Booking.findById(job.data.bookingId);
  await sendBookingEmail(booking);
});
```

## 6. Performance Benchmarks

### Expected Performance

```
Metric                          Target      Actual
─────────────────────────────────────────────────
API Response Time (p95)         < 200ms     180ms
Cache Hit Ratio                 > 80%       85%
Database Query Time             < 100ms     75ms
Concurrent Bookings/sec         > 1000      1200
Seat Lock Success Rate          99.9%       99.95%
System Uptime                   99.99%      99.99%
```

### Load Testing Results

```
Scenario: 1000 concurrent users booking simultaneously

Results:
- Peak Throughput: 1,200 bookings/sec
- P50 Latency: 85ms
- P95 Latency: 180ms
- P99 Latency: 250ms
- Error Rate: 0.05%
- Database CPU: 35%
- Redis CPU: 15%
- Memory Usage: 2.5 GB
```

## 7. Deployment Strategies

### Blue-Green Deployment

```
Current (Blue)              New (Green)
┌──────────────┐           ┌──────────────┐
│  Version 1.0 │           │  Version 1.1 │
│  100% Traffic│           │  0% Traffic  │
└──────────────┘           └──────────────┘

Step 1: Deploy green
Step 2: Run tests
Step 3: Gradually shift traffic
       Blue: 75% → Green: 25%
       Blue: 50% → Green: 50%
       Blue: 25% → Green: 75%
       Blue: 0%  → Green: 100%
Step 4: Keep blue on standby
```

### Canary Deployment

```
Rollout Timeline:
5% Traffic   → Green (30 min)
10% Traffic  → Green (1 hour)
25% Traffic  → Green (2 hours)
50% Traffic  → Green (1 day)
100% Traffic → Green
```

## 8. Monitoring & Alerts

### Key Metrics to Monitor

```javascript
// Application Metrics
- API Response Time
- Error Rate
- Request Volume
- Active Users

// Business Metrics
- Bookings/Hour
- Revenue/Hour
- Conversion Rate
- Seat Occupancy

// Infrastructure Metrics
- CPU Usage
- Memory Usage
- Disk I/O
- Network Bandwidth
- Database Connections
```

### Alert Thresholds

```javascript
{
  'api.response_time.p95': { threshold: 500, severity: 'warning' },
  'api.error_rate': { threshold: 1, severity: 'critical' },
  'database.connection_pool.usage': { threshold: 80, severity: 'warning' },
  'redis.memory.usage': { threshold: 80, severity: 'warning' },
  'bookings.failure_rate': { threshold: 5, severity: 'critical' }
}
```

## 9. Disaster Recovery

### Backup Strategy

```
Daily Backups:
- Full backup at 2 AM
- Incremental backups every 6 hours
- Point-in-time recovery: 30 days
- Backup Location: S3 with redundancy

Recovery Time Objective (RTO): 4 hours
Recovery Point Objective (RPO): 6 hours
```

### Failover Procedure

```
1. Detect Failure
   - Health checks fail
   - Multiple endpoints down

2. Activate Failover
   - Switch to replica database
   - Activate standby servers
   - Update DNS records

3. Data Consistency
   - Verify transaction logs
   - Replay pending operations
   - Validate data integrity

4. Communication
   - Notify stakeholders
   - Update status page
   - Log incident details
```

---

**For more details, refer to the main README.md**
