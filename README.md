# OPD Token Management System - Complete Logic Documentation

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Data Models & Relationships](#data-models--relationships)
4. [Complete Logic Flow](#complete-logic-flow)
5. [Priority System](#priority-system)
6. [Token Booking Logic](#token-booking-logic)
7. [Queue Management Logic](#queue-management-logic)
8. [API Endpoints - Detailed Logic](#api-endpoints---detailed-logic)
9. [Setup & Installation](#setup--installation)
10. [Usage Examples](#usage-examples)

---

## 🎯 Project Overview

This is an **OPD (Outpatient Department) Token Management System** built with Node.js, Express, and MongoDB. The system manages patient appointments/tokens for doctors in a hospital OPD setting.

### Key Features:
- **Doctor Management**: Create and manage doctors with their departments
- **Slot Management**: Create time slots for doctors with capacity limits
- **Token Booking**: Book tokens for patients with priority-based queue management
- **Queue Viewing**: View prioritized queue for any slot
- **Overflow Handling**: Emergency cases can be accommodated even when slots are full

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Express Server                        │
│                    (Port 3000)                          │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                    MongoDB Database                      │
│              (mongodb://127.0.0.1:27017/opdtoken)       │
│                                                          │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐         │
│  │ Doctors  │    │  Slots   │    │  Tokens  │         │
│  │          │    │          │    │          │         │
│  │ - name   │◄───│ doctorId │◄───│ doctorId │         │
│  │ - dept   │    │ - time   │    │ slotId   │         │
│  └──────────┘    │ - maxCap │    │ - source │         │
│                  │ - currCnt│    │ - priority│        │
│                  └──────────┘    │ - tokenNo │        │
│                                  │ - overflow│        │
│                                  │ - status  │        │
│                                  └──────────┘         │
└─────────────────────────────────────────────────────────┘
```

### Folder Structure:
```
opdbackend/
├── src/
│   ├── app.js              # Express app configuration & MongoDB connection
│   ├── server.js           # Server entry point (starts on port 3000)
│   ├── models/
│   │   ├── Doctor.js       # Doctor data model
│   │   ├── Slot.js         # Slot data model
│   │   └── Token.js        # Token data model
│   ├── routes/
│   │   ├── doctor.routes.js   # Doctor CRUD endpoints
│   │   ├── slot.routes.js     # Slot CRUD endpoints
│   │   └── token.routes.js    # Token booking & queue endpoints
│   └── utils/
│       └── priority.js     # Priority scoring utility
├── package.json
└── README.md
```

---

## 📊 Data Models & Relationships

### 1. Doctor Model (`models/Doctor.js`)
```javascript
{
  name: String,           // Doctor's name (e.g., "Dr. John Smith")
  department: String     // Department name (e.g., "Cardiology")
}
```

**Purpose**: Stores doctor information. Each doctor can have multiple slots.

---

### 2. Slot Model (`models/Slot.js`)
```javascript
{
  doctorId: ObjectId,           // Reference to Doctor
  time: String,                 // Time slot (e.g., "10:00 AM")
  maxCapacity: Number,          // Maximum patients allowed
  currentCount: Number (default: 0)  // Current number of booked tokens
}
```

**Purpose**: Represents a time slot for a specific doctor. Tracks how many tokens have been booked vs. the maximum capacity.

**Key Logic**:
- `currentCount` increments each time a token is successfully booked
- When `currentCount >= maxCapacity`, the slot is considered "full"
- Emergency cases can still be booked even when full (overflow)

---

### 3. Token Model (`models/Token.js`)
```javascript
{
  patientName: String,          // Patient's name
  doctorId: ObjectId,           // Reference to Doctor
  slotId: ObjectId,            // Reference to Slot
  source: String,              // Booking source (EMERGENCY, PAID, etc.)
  priorityScore: Number,        // Calculated priority score
  tokenNumber: Number,          // Token number in sequence
  isOverflow: Boolean,          // Whether token exceeds slot capacity
  status: String (default: "ACTIVE"),  // Token status
  createdAt: Date,              // Auto-generated timestamp
  updatedAt: Date               // Auto-generated timestamp
}
```

**Purpose**: Represents a patient's token/appointment. Contains all information needed for queue management.

**Key Fields Explained**:
- **`source`**: How the patient booked (WALKIN, ONLINE, PAID, FOLLOWUP, EMERGENCY)
- **`priorityScore`**: Numeric score determining queue position (higher = higher priority)
- **`tokenNumber`**: Sequential number assigned to the token
- **`isOverflow`**: `true` if token was created when slot was already full (only for EMERGENCY)
- **`status`**: Current status (default: "ACTIVE", can be used for completed/cancelled tokens)

---

## 🔄 Complete Logic Flow

### High-Level Flow:

```
1. CREATE DOCTOR
   └─> Doctor stored in database

2. CREATE SLOT (for a doctor)
   └─> Slot created with maxCapacity
   └─> currentCount initialized to 0

3. BOOK TOKEN (for a patient)
   ├─> Check if slot exists
   ├─> Calculate priority score based on source
   ├─> Check slot capacity
   │   ├─> If available: Create normal token, increment currentCount
   │   └─> If full:
   │       ├─> If EMERGENCY: Create overflow token (isOverflow: true)
   │       └─> Otherwise: Reject booking
   └─> Return token with tokenNumber

4. VIEW QUEUE
   └─> Fetch all ACTIVE tokens for slot
   └─> Sort by: isOverflow (desc), priorityScore (desc), createdAt (asc)
   └─> Return prioritized queue
```

---

## ⚖️ Priority System

### How Priority Works (`utils/priority.js`)

The system assigns priority scores based on the booking source:

| Source     | Priority Score | Use Case                          |
|------------|---------------|-----------------------------------|
| EMERGENCY  | 100           | Critical/urgent cases              |
| PAID       | 70            | Patients who paid for priority     |
| FOLLOWUP   | 50            | Follow-up appointments             |
| ONLINE     | 30            | Online bookings                    |
| WALKIN     | 20            | Walk-in patients                   |
| Other      | 10            | Default/unknown sources            |

**Logic**:
```javascript
function getPriorityScore(source) {
  const map = {
    EMERGENCY: 100,
    PAID: 70,
    FOLLOWUP: 50,
    ONLINE: 30,
    WALKIN: 20
  };
  return map[source] || 10;  // Default to 10 if source not recognized
}
```

**Why Priority Matters**:
- Higher priority tokens are served first in the queue
- Emergency cases get highest priority (100)
- Paid patients get better position than walk-ins
- Queue is sorted by priority score (descending)

---

## 🎫 Token Booking Logic

### Complete Flow (`routes/token.routes.js` - POST `/tokens/book`)

#### Step 1: Extract Request Data
```javascript
const { patientName, doctorId, slotId, source } = req.body;
```
- Validates that all required fields are present

#### Step 2: Validate Slot Exists
```javascript
const slot = await Slot.findById(slotId);
if (!slot) return res.status(404).json({ message: "Slot not found" });
```
- Checks if the slot exists in database
- Returns 404 error if slot not found

#### Step 3: Calculate Priority Score
```javascript
const priorityScore = getPriorityScore(source);
```
- Calls utility function to get priority score based on source
- Logs the priority calculation

#### Step 4: Check Slot Capacity

**Scenario A: Slot Has Available Capacity**
```javascript
if (slot.currentCount < slot.maxCapacity) {
  // Create normal token
  const token = await Token.create({
    patientName,
    doctorId,
    slotId,
    source,
    priorityScore,
    tokenNumber: slot.currentCount + 1,  // Next sequential number
    isOverflow: false                     // Normal booking
  });
  
  // Increment slot counter
  slot.currentCount++;
  await slot.save();
  
  return res.json(token);
}
```

**Logic**:
- If `currentCount < maxCapacity`, slot has space
- Token number = `currentCount + 1` (sequential numbering)
- `isOverflow = false` (normal booking)
- Increment `slot.currentCount` to track bookings
- Save slot to persist the count

**Scenario B: Slot is Full - Emergency Case**
```javascript
if (source === "EMERGENCY") {
  const token = await Token.create({
    patientName,
    doctorId,
    slotId,
    source,
    priorityScore,
    tokenNumber: slot.currentCount + 1,
    isOverflow: true  // Overflow token
  });
  
  return res.json(token);
}
```

**Logic**:
- Even when slot is full (`currentCount >= maxCapacity`)
- Emergency cases can still be booked
- `isOverflow = true` (indicates overflow booking)
- Token number still assigned sequentially
- **Note**: `slot.currentCount` is NOT incremented for overflow tokens
- This allows tracking of normal capacity vs. overflow

**Scenario C: Slot is Full - Non-Emergency**
```javascript
res.status(400).json({ message: "Slot full" });
```

**Logic**:
- If slot is full AND source is not EMERGENCY
- Booking is rejected
- Returns 400 error with "Slot full" message

### Example Scenarios:

**Example 1: Normal Booking**
- Slot: maxCapacity = 10, currentCount = 5
- Request: Book token for WALKIN patient
- Result: ✅ Token created, tokenNumber = 6, isOverflow = false, currentCount = 6

**Example 2: Emergency Overflow**
- Slot: maxCapacity = 10, currentCount = 10 (full)
- Request: Book token for EMERGENCY patient
- Result: ✅ Token created, tokenNumber = 11, isOverflow = true, currentCount = 10 (unchanged)

**Example 3: Rejected Booking**
- Slot: maxCapacity = 10, currentCount = 10 (full)
- Request: Book token for WALKIN patient
- Result: ❌ 400 Error: "Slot full"

---

## 📋 Queue Management Logic

### Queue Viewing (`routes/token.routes.js` - GET `/tokens/queue/:slotId`)

#### Step 1: Fetch Active Tokens
```javascript
const tokens = await Token.find({
  slotId: req.params.slotId,
  status: "ACTIVE"
})
```

**Logic**:
- Fetches all tokens for the specified slot
- Only includes tokens with `status: "ACTIVE"`
- Filters out completed/cancelled tokens

#### Step 2: Sort Tokens
```javascript
.sort({
  isOverflow: -1,        // Overflow tokens first (descending: true before false)
  priorityScore: -1,      // Higher priority first (descending)
  createdAt: 1           // Earlier bookings first (ascending)
})
```

**Sorting Logic Explained**:

1. **Primary Sort: `isOverflow: -1`**
   - Overflow tokens (`isOverflow: true`) appear first
   - Normal tokens (`isOverflow: false`) appear after
   - This ensures emergency overflow cases are handled first

2. **Secondary Sort: `priorityScore: -1`**
   - Within each group (overflow/normal), sort by priority
   - Higher priority scores come first
   - Example: EMERGENCY (100) before PAID (70) before WALKIN (20)

3. **Tertiary Sort: `createdAt: 1`**
   - For tokens with same overflow status and priority score
   - Earlier bookings come first (FIFO - First In First Out)
   - Ensures fairness for same-priority patients

### Example Queue Order:

Given these tokens:
1. Patient A: WALKIN, isOverflow: false, priorityScore: 20, createdAt: 10:00
2. Patient B: EMERGENCY, isOverflow: true, priorityScore: 100, createdAt: 10:05
3. Patient C: PAID, isOverflow: false, priorityScore: 70, createdAt: 10:02
4. Patient D: EMERGENCY, isOverflow: false, priorityScore: 100, createdAt: 10:01
5. Patient E: WALKIN, isOverflow: false, priorityScore: 20, createdAt: 10:03

**Sorted Queue Order**:
1. **Patient B** (EMERGENCY overflow) - Overflow first
2. **Patient D** (EMERGENCY normal) - Higher priority (100)
3. **Patient C** (PAID) - Higher priority (70)
4. **Patient A** (WALKIN, 10:00) - Lower priority, but earlier
5. **Patient E** (WALKIN, 10:03) - Lower priority, later booking

---

## 🔌 API Endpoints - Detailed Logic

### Doctor Endpoints (`/doctors`)

#### POST `/doctors` - Create Doctor
**Logic**:
1. Receives `{ name, department }` in request body
2. Creates new Doctor document in MongoDB
3. Returns created doctor object
4. Logs creation to console

**Example Request**:
```json
POST http://localhost:3000/doctors
{
  "name": "Dr. Jane Smith",
  "department": "Pediatrics"
}
```

**Example Response**:
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Dr. Jane Smith",
  "department": "Pediatrics"
}
```

#### GET `/doctors` - Get All Doctors
**Logic**:
1. Fetches all doctors from database
2. Logs each doctor to console
3. Returns array of all doctors

**Example Response**:
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Dr. Jane Smith",
    "department": "Pediatrics"
  },
  {
    "_id": "507f1f77bcf86cd799439012",
    "name": "Dr. John Doe",
    "department": "Cardiology"
  }
]
```

---

### Slot Endpoints (`/slots`)

#### POST `/slots` - Create Slot
**Logic**:
1. Receives `{ doctorId, time, maxCapacity }` in request body
2. Creates new Slot document
3. `currentCount` defaults to 0
4. Returns created slot object
5. Logs creation to console

**Example Request**:
```json
POST http://localhost:3000/slots
{
  "doctorId": "507f1f77bcf86cd799439011",
  "time": "10:00 AM",
  "maxCapacity": 10
}
```

**Example Response**:
```json
{
  "_id": "507f1f77bcf86cd799439013",
  "doctorId": "507f1f77bcf86cd799439011",
  "time": "10:00 AM",
  "maxCapacity": 10,
  "currentCount": 0
}
```

#### GET `/slots` - Get All Slots
**Logic**:
1. Fetches all slots from database
2. Logs each slot with capacity info
3. Returns array of all slots

**Example Response**:
```json
[
  {
    "_id": "507f1f77bcf86cd799439013",
    "doctorId": "507f1f77bcf86cd799439011",
    "time": "10:00 AM",
    "maxCapacity": 10,
    "currentCount": 5
  }
]
```

---

### Token Endpoints (`/tokens`)

#### POST `/tokens/book` - Book Token
**Complete Logic**: See [Token Booking Logic](#token-booking-logic) section above.

**Example Request**:
```json
POST http://localhost:3000/tokens/book
{
  "patientName": "John Doe",
  "doctorId": "507f1f77bcf86cd799439011",
  "slotId": "507f1f77bcf86cd799439013",
  "source": "WALKIN"
}
```

**Example Response (Success)**:
```json
{
  "_id": "507f1f77bcf86cd799439014",
  "patientName": "John Doe",
  "doctorId": "507f1f77bcf86cd799439011",
  "slotId": "507f1f77bcf86cd799439013",
  "source": "WALKIN",
  "priorityScore": 20,
  "tokenNumber": 1,
  "isOverflow": false,
  "status": "ACTIVE",
  "createdAt": "2026-01-29T10:00:00.000Z",
  "updatedAt": "2026-01-29T10:00:00.000Z"
}
```

**Example Response (Slot Full)**:
```json
{
  "message": "Slot full"
}
```
Status: 400

**Example Response (Slot Not Found)**:
```json
{
  "message": "Slot not found"
}
```
Status: 404

#### GET `/tokens/queue/:slotId` - View Queue
**Complete Logic**: See [Queue Management Logic](#queue-management-logic) section above.

**Example Request**:
```
GET http://localhost:3000/tokens/queue/507f1f77bcf86cd799439013
```

**Example Response**:
```json
[
  {
    "_id": "507f1f77bcf86cd799439015",
    "patientName": "Emergency Patient",
    "source": "EMERGENCY",
    "priorityScore": 100,
    "tokenNumber": 11,
    "isOverflow": true,
    "status": "ACTIVE"
  },
  {
    "_id": "507f1f77bcf86cd799439014",
    "patientName": "John Doe",
    "source": "WALKIN",
    "priorityScore": 20,
    "tokenNumber": 1,
    "isOverflow": false,
    "status": "ACTIVE"
  }
]
```

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running on localhost:27017)
- npm or yarn

### Installation Steps

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start MongoDB**
   ```bash
   # Make sure MongoDB is running on localhost:27017
   # MongoDB will create database "opdtoken" automatically on first connection
   ```

3. **Start the Server**
   ```bash
   node src/server.js
   ```
   
   Or with nodemon (auto-restart on changes):
   ```bash
   npx nodemon src/server.js
   ```

4. **Verify Server is Running**
   ```
   🟢 MongoDB Connected
   🚀 OPD Server running on port 3000
   ```

### Environment Configuration

The server is configured to:
- **Port**: 3000
- **MongoDB**: `mongodb://127.0.0.1:27017/opdtoken`
- **Database Name**: `opdtoken`

To change these, modify:
- Port: `src/server.js` (line 3)
- MongoDB URL: `src/app.js` (line 8)

---

## 💡 Usage Examples

### Complete Workflow Example

#### Step 1: Create a Doctor
```bash
POST http://localhost:3000/doctors
{
  "name": "Dr. Sarah Johnson",
  "department": "Cardiology"
}
```
**Response**: `{ "_id": "doc123", "name": "Dr. Sarah Johnson", "department": "Cardiology" }`

#### Step 2: Create a Slot for the Doctor
```bash
POST http://localhost:3000/slots
{
  "doctorId": "doc123",
  "time": "10:00 AM",
  "maxCapacity": 5
}
```
**Response**: `{ "_id": "slot123", "doctorId": "doc123", "time": "10:00 AM", "maxCapacity": 5, "currentCount": 0 }`

#### Step 3: Book Multiple Tokens
```bash
# Token 1 - WALKIN
POST http://localhost:3000/tokens/book
{
  "patientName": "Patient A",
  "doctorId": "doc123",
  "slotId": "slot123",
  "source": "WALKIN"
}
# Response: tokenNumber: 1, priorityScore: 20

# Token 2 - PAID
POST http://localhost:3000/tokens/book
{
  "patientName": "Patient B",
  "doctorId": "doc123",
  "slotId": "slot123",
  "source": "PAID"
}
# Response: tokenNumber: 2, priorityScore: 70

# Token 3 - EMERGENCY
POST http://localhost:3000/tokens/book
{
  "patientName": "Patient C",
  "doctorId": "doc123",
  "slotId": "slot123",
  "source": "EMERGENCY"
}
# Response: tokenNumber: 3, priorityScore: 100
```

#### Step 4: View the Queue
```bash
GET http://localhost:3000/tokens/queue/slot123
```

**Response** (sorted by priority):
```json
[
  {
    "patientName": "Patient C",
    "source": "EMERGENCY",
    "priorityScore": 100,
    "tokenNumber": 3
  },
  {
    "patientName": "Patient B",
    "source": "PAID",
    "priorityScore": 70,
    "tokenNumber": 2
  },
  {
    "patientName": "Patient A",
    "source": "WALKIN",
    "priorityScore": 20,
    "tokenNumber": 1
  }
]
```

**Note**: Even though Patient C booked last, they appear first in the queue due to highest priority (EMERGENCY).

#### Step 5: Test Overflow Scenario
```bash
# Fill the slot to capacity (book 2 more tokens)
# Then try to book an EMERGENCY when slot is full
POST http://localhost:3000/tokens/book
{
  "patientName": "Emergency Overflow",
  "doctorId": "doc123",
  "slotId": "slot123",
  "source": "EMERGENCY"
}
# Response: tokenNumber: 6, isOverflow: true
# Slot currentCount remains 5, but token is created
```

---

## 🔍 Key Design Decisions

### Why `currentCount` Doesn't Increment for Overflow?
- Overflow tokens exceed normal capacity
- Keeping `currentCount` at `maxCapacity` helps track:
  - How many normal bookings were made
  - How many overflow bookings exist
- Useful for reporting and capacity planning

### Why Sort by `isOverflow` First?
- Overflow tokens represent emergency cases that exceeded capacity
- They should be handled immediately, regardless of other priorities
- Ensures critical cases don't wait behind normal bookings

### Why Use Priority Scores Instead of Simple Ranking?
- Flexible system: Easy to add new source types
- Numeric scores allow fine-grained priority control
- Can adjust priorities without changing queue logic
- Supports future enhancements (e.g., dynamic priority based on patient history)

---

## 📝 Notes

- All timestamps are automatically managed by Mongoose (`timestamps: true`)
- Token status defaults to "ACTIVE" but can be extended for "COMPLETED", "CANCELLED", etc.
- The system uses MongoDB ObjectIds for all references
- Console logging is used throughout for debugging and monitoring
- Error handling is basic - can be enhanced with try-catch blocks and validation middleware

---

## 🛠️ Future Enhancements

Potential improvements:
- Add authentication/authorization
- Add input validation middleware
- Add error handling middleware
- Add token cancellation endpoint
- Add token completion endpoint (update status)
- Add doctor-specific queue viewing
- Add patient history tracking
- Add reporting/analytics endpoints
- Add pagination for large queues
- Add search/filter capabilities

---
---

**Built with**: Node.js, Express.js, MongoDB, Mongoose

