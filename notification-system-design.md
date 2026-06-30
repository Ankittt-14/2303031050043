# Notification System Design

---

## Stage 1

### REST API Design — Campus Notification Platform

#### Overview
The notification platform allows students to receive real-time updates about Placements, Events, and Results. The API follows RESTful conventions with consistent naming, versioning, and structured JSON schemas.

---

### API Endpoints

#### 1. Get All Notifications
```
GET /api/notifications
```

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
Accept: application/json
```

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 10, max: 50) |
| notification_type | string | No | Filter: "Placement", "Result", "Event" |
| is_read | boolean | No | Filter by read/unread |

**Response (200 OK):**
```json
{
  "notifications": [
    {
      "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
      "type": "Placement",
      "message": "Campus placement drive is scheduled for Friday",
      "timestamp": "2026-04-22 17:51:30",
      "is_read": false
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_count": 48,
    "limit": 10
  }
}
```

**Response (401 Unauthorized):**
```json
{ "error": "Unauthorized", "message": "Missing or invalid token" }
```

**Response (500 Internal Server Error):**
```json
{ "error": "Internal server error", "message": "Unexpected error occurred" }
```

---

#### 2. Get Single Notification
```
GET /api/notifications/:id
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "id": "d146095a-0d86-4a34-9e69-3900a14576bc",
  "type": "Placement",
  "message": "Campus placement drive is scheduled for Friday",
  "timestamp": "2026-04-22 17:51:30",
  "is_read": false
}
```

**Response (404 Not Found):**
```json
{ "error": "Not found", "message": "Notification not found" }
```

---

#### 3. Mark Notification as Read
```
PATCH /api/notifications/:id/read
```

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Response (200 OK):**
```json
{ "id": "d146095a-...", "is_read": true, "updated_at": "2026-04-22 18:00:00" }
```

---

#### 4. Mark All as Read
```
PATCH /api/notifications/mark-all-read
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{ "updated_count": 15, "message": "All notifications marked as read" }
```

---

#### 5. Send Notification (Admin/System)
```
POST /api/notifications
```

**Headers:**
```
Authorization: Bearer <admin-token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "student_ids": ["student-001", "student-002"],
  "type": "Placement",
  "message": "Campus placement drive is scheduled for Friday",
  "send_email": true
}
```

**Response (202 Accepted):**
```json
{
  "job_id": "job-abc-123",
  "status": "queued",
  "total_recipients": 2
}
```

---

### Real-Time Notification Mechanism

**Approach: Server-Sent Events (SSE)**

SSE provides a lightweight, unidirectional connection from server to client — ideal for notification delivery without the overhead of WebSockets.

```
GET /api/notifications/stream
Headers:
  Authorization: Bearer <token>
  Accept: text/event-stream
  Cache-Control: no-cache
```

**Event Format:**
```
id: d146095a-0d86-4a34-9e69-3900a14576bc
event: notification
data: {"type":"Placement","message":"Drive scheduled Friday","timestamp":"2026-04-22 17:51:30"}

```

**Why SSE over WebSockets:**
- Notifications are server → client only (no bidirectional need)
- Automatic reconnect built into browser EventSource API
- Works over standard HTTP/1.1, easier to load balance
- Lower memory footprint per connection

---

## Stage 2

### Persistent Storage — Database Design

**Chosen Database: PostgreSQL (Relational)**

**Reasoning:**
- Notifications have structured, predictable schema
- Complex queries needed (filter by type, student, date range)
- ACID compliance for reliable delivery tracking
- Native `ENUM` support for notification types
- Mature indexing and partitioning support for scale

---

### Schema

```sql
-- Students table
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type notification_type NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ENUM for notification types
CREATE TYPE notification_type AS ENUM ('Placement', 'Result', 'Event');

-- Student-Notification mapping (tracks read status per student)
CREATE TABLE student_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, notification_id)
);
```

---

### Scaling Problems at 50,000 Students / 5,000,000 Notifications

1. **Full table scans** on large tables without proper indexes → slow queries
2. **N+1 queries** when joining student_notifications with notifications
3. **Write bottleneck** when broadcasting to all students simultaneously (50,000 inserts per notification)
4. **Storage growth** — 5M rows requires archival strategy
5. **Connection pool exhaustion** under peak load

**Solutions:**
- Composite indexes on frequently queried columns
- Table partitioning by `created_at` (monthly partitions)
- Batch inserts with chunking for bulk broadcasts
- Read replicas for SELECT-heavy workloads
- Connection pooling via PgBouncer

---

### Key Queries

**Fetch unread notifications for a student (paginated):**
```sql
SELECT n.id, n.type, n.message, n.created_at, sn.is_read
FROM student_notifications sn
JOIN notifications n ON sn.notification_id = n.id
WHERE sn.student_id = $1
  AND sn.is_read = false
ORDER BY n.created_at DESC
LIMIT $2 OFFSET $3;
```

**Count unread per student:**
```sql
SELECT COUNT(*) FROM student_notifications
WHERE student_id = $1 AND is_read = false;
```

---

## Stage 3

### Query Analysis & Optimization

**Original slow query:**
```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

---

### Why Is This Slow?

1. **`SELECT *`** — fetches all columns including large TEXT fields unnecessarily
2. **No index on `(studentID, isRead, createdAt)`** — forces a full table scan at 5M rows
3. **`ORDER BY createdAt ASC`** — sort on unindexed column adds O(n log n) cost
4. **Likely wrong table design** — `studentID` and `isRead` should be in a join table (student_notifications), not in the notifications table itself

**Computation cost without index:** O(n) scan + O(n log n) sort = very slow at 5M rows.

---

### Fix: Proper Composite Index

```sql
-- On student_notifications table
CREATE INDEX idx_student_notifications_lookup
ON student_notifications (student_id, is_read, created_at DESC);

-- On notifications table for type filtering
CREATE INDEX idx_notifications_type_created
ON notifications (type, created_at DESC);
```

**Why NOT index every column:**
- Every index costs write performance (INSERT/UPDATE/DELETE are slower)
- Indexes consume significant disk space
- The query optimizer may not use multiple single-column indexes efficiently
- Only index columns used in WHERE, JOIN, and ORDER BY clauses

---

### Corrected Optimized Query

```sql
SELECT n.id, n.type, n.message, n.created_at
FROM student_notifications sn
JOIN notifications n ON sn.notification_id = n.id
WHERE sn.student_id = $1
  AND sn.is_read = false
ORDER BY n.created_at DESC;
```

---

### Query: Placement Notifications in Last 7 Days

```sql
SELECT sn.student_id, n.id, n.message, n.created_at
FROM student_notifications sn
JOIN notifications n ON sn.notification_id = n.id
WHERE n.type = 'Placement'
  AND n.created_at >= NOW() - INTERVAL '7 days'
ORDER BY n.created_at DESC;
```

This uses the `idx_notifications_type_created` index efficiently.

---

## Stage 4

### Caching Strategy for Notifications

**Problem:** DB is overwhelmed on every page load for every student.

**Solution: Redis Caching with TTL**

---

### Cache Design

**Cache Key Pattern:**
```
notifications:{student_id}:page:{page}:type:{type}:unread:{is_read}
```

**Example:**
```
notifications:uuid-123:page:1:type:All:unread:false
```

**TTL:** 60 seconds for notification lists (balance freshness vs. load)

---

### Implementation Flow

```
Client Request
     ↓
Backend checks Redis for cache key
     ↓
[Cache HIT] → Return cached JSON (< 5ms)
     ↓
[Cache MISS] → Query PostgreSQL
     ↓
Store result in Redis with TTL=60s
     ↓
Return result to client
```

---

### Cache Invalidation

- When a new notification is broadcast → **invalidate all** `notifications:*` keys
- When a student marks a notification read → **invalidate** their specific keys
- Use Redis pub/sub or keyspace notifications for proactive invalidation

---

### Tradeoffs

| Strategy | Pro | Con |
|----------|-----|-----|
| TTL-based (60s) | Simple, self-healing | Stale data for up to 60s |
| Write-through | Always fresh | Complex, more writes |
| Event-driven invalidation | Real-time fresh | Harder to implement, risk of thundering herd |

**Recommended:** TTL-based with event-driven invalidation on writes for balance.

---

## Stage 5

### Bulk Notification Redesign — Reliability & Scalability

**Original Pseudocode Problem:**
```python
function notify_all(student_ids: array, message: string):
    for student_id in student_ids:
        send_email(student_id, message)   # blocks — if this fails, loop stops
        save_to_db(student_id, message)   # coupled to email success
        push_to_app(student_id, message)
```

**Issues Identified:**
1. **Sequential loop** — 50,000 iterations is extremely slow
2. **Tightly coupled** — email failure stops DB save and in-app push
3. **No retry logic** — if `send_email` fails at student 200, remaining 49,800 never get notified
4. **No partial failure handling** — entire batch fails silently
5. **Blocking** — server hangs during entire operation

**Should DB save and email happen together?**
**No.** They must be decoupled. DB save should happen first and immediately (source of truth). Email and in-app push are delivery mechanisms and should be asynchronous. This ensures data integrity even if delivery fails.

---

### Revised Pseudocode (Message Queue Architecture)

```python
function notify_all(student_ids: array, message: string):
    # Step 1: Save notification to DB immediately (source of truth)
    notification_id = save_notification_to_db(message, type="Placement")

    # Step 2: Save all student_notifications records in bulk (single transaction)
    bulk_insert_student_notifications(student_ids, notification_id)

    # Step 3: Enqueue delivery jobs (non-blocking, decoupled)
    for chunk in split_into_chunks(student_ids, size=500):
        enqueue_job(queue="email_delivery", payload={
            "student_ids": chunk,
            "notification_id": notification_id,
            "message": message,
            "retry_count": 0,
            "max_retries": 3
        })

    return { status: "queued", notification_id: notification_id }


# Worker processes jobs independently
function email_worker(job):
    for student_id in job.student_ids:
        try:
            send_email(student_id, job.message)
            push_to_app(student_id, job.notification_id)
            log_delivery_success(student_id, job.notification_id)
        except EmailError as e:
            log_delivery_failure(student_id, job.notification_id, e)
            if job.retry_count < job.max_retries:
                requeue_job(job, retry_count=job.retry_count + 1, delay_seconds=30)
```

**Key Improvements:**
- DB save is atomic and immediate — no data loss
- 50,000 students split into chunks of 500 → 100 parallel workers
- Failed emails are retried up to 3 times with backoff
- Email and in-app push are independent (email failure won't block in-app)
- API returns immediately (202 Accepted), processing is async

---

## Stage 6

### Priority Inbox — Approach

**Priority Score Formula:**
```
priority_score = (type_weight × 0.6) + (recency_score × 0.4)
```

**Type Weights:**
| Type | Weight |
|------|--------|
| Placement | 3 |
| Result | 2 |
| Event | 1 |

**Recency Score:**
- Normalize timestamps: most recent = 1.0, oldest = 0.0
- `recency_score = 1 - (age_ms / max_age_ms)`

**Implementation:** Fetch all notifications from the API, compute scores client-side, sort descending, slice top N. See `priority-inbox.js` for working code.
