# OPD Backend - Postman Collection Guide

## Base URL
```
http://localhost:3000
```

---

## 📁 Project Folder Structure

```
opdbackend/
├── src/
│   ├── app.js                 # Express app configuration
│   ├── server.js              # Server entry point (port 3000)
│   ├── models/
│   │   ├── Doctor.js          # Doctor model
│   │   ├── Slot.js            # Slot model
│   │   └── Token.js           # Token model
│   ├── routes/
│   │   ├── doctor.routes.js   # Doctor endpoints
│   │   ├── slot.routes.js     # Slot endpoints
│   │   └── token.routes.js    # Token endpoints
│   └── utils/
│       └── priority.js        # Priority scoring utility
├── package.json
└── node_modules/
```

---

## 🚀 API Endpoints

### 1. DOCTOR ENDPOINTS (`/doctors`)

#### Create Doctor
- **Method:** `POST`
- **URL:** `http://localhost:3000/doctors`
- **Headers:** 
  ```
  Content-Type: application/json
  ```
- **Body (JSON):**
  ```json
  {
    "name": "Dr. John Smith",
    "department": "Cardiology"
  }
  ```
- **Response:** Created doctor object

#### Get All Doctors
- **Method:** `GET`
- **URL:** `http://localhost:3000/doctors`
- **Response:** Array of all doctors
  ```json
  [
    {
      "_id": "...",
      "name": "Dr. John Smith",
      "department": "Cardiology"
    }
  ]
  ```

---

### 2. SLOT ENDPOINTS (`/slots`)

#### Create Slot
- **Method:** `POST`
- **URL:** `http://localhost:3000/slots`
- **Headers:** 
  ```
  Content-Type: application/json
  ```
- **Body (JSON):**
  ```json
  {
    "doctorId": "507f1f77bcf86cd799439011",
    "time": "10:00 AM",
    "maxCapacity": 10
  }
  ```
- **Response:** Created slot object

#### Get All Slots
- **Method:** `GET`
- **URL:** `http://localhost:3000/slots`
- **Response:** Array of all slots
  ```json
  [
    {
      "_id": "...",
      "doctorId": "...",
      "time": "10:00 AM",
      "maxCapacity": 10,
      "currentCount": 0
    }
  ]
  ```

---

### 3. TOKEN ENDPOINTS (`/tokens`)

#### Book Token
- **Method:** `POST`
- **URL:** `http://localhost:3000/tokens/book`
- **Headers:** 
  ```
  Content-Type: application/json
  ```
- **Body (JSON):**
  ```json
  {
    "patientName": "John Doe",
    "doctorId": "507f1f77bcf86cd799439011",
    "slotId": "507f1f77bcf86cd799439012",
    "source": "WALKIN"
  }
  ```
- **Valid Source Values:**
  - `EMERGENCY` (Priority: 100)
  - `PAID` (Priority: 70)
  - `FOLLOWUP` (Priority: 50)
  - `ONLINE` (Priority: 30)
  - `WALKIN` (Priority: 20)
- **Response:** Created token object
  ```json
  {
    "_id": "...",
    "patientName": "John Doe",
    "doctorId": "...",
    "slotId": "...",
    "source": "WALKIN",
    "priorityScore": 20,
    "tokenNumber": 1,
    "isOverflow": false,
    "status": "ACTIVE",
    "createdAt": "...",
    "updatedAt": "..."
  }
  ```

#### View Queue for Slot
- **Method:** `GET`
- **URL:** `http://localhost:3000/tokens/queue/:slotId`
- **Example:** `http://localhost:3000/tokens/queue/507f1f77bcf86cd799439012`
- **Response:** Array of active tokens sorted by priority
  ```json
  [
    {
      "_id": "...",
      "patientName": "John Doe",
      "source": "EMERGENCY",
      "priorityScore": 100,
      "tokenNumber": 1,
      "isOverflow": false,
      "status": "ACTIVE"
    }
  ]
  ```

---

## 📝 Postman Collection Setup

### Step 1: Create a New Collection
1. Open Postman
2. Click "New" → "Collection"
3. Name it: "OPD Backend API"

### Step 2: Add Environment Variables (Optional)
Create an environment with:
- `base_url`: `http://localhost:3000`
- Then use `{{base_url}}` in your requests

### Step 3: Create Requests

#### Folder: Doctors
1. **Create Doctor** (POST)
   - URL: `{{base_url}}/doctors`
   - Body: See example above

2. **Get All Doctors** (GET)
   - URL: `{{base_url}}/doctors`

#### Folder: Slots
1. **Create Slot** (POST)
   - URL: `{{base_url}}/slots`
   - Body: See example above

2. **Get All Slots** (GET)
   - URL: `{{base_url}}/slots`

#### Folder: Tokens
1. **Book Token** (POST)
   - URL: `{{base_url}}/tokens/book`
   - Body: See example above

2. **View Queue** (GET)
   - URL: `{{base_url}}/tokens/queue/:slotId`
   - Replace `:slotId` with actual slot ID

---

## 🔄 Testing Flow

1. **Create a Doctor:**
   ```
   POST /doctors
   { "name": "Dr. Jane Doe", "department": "Pediatrics" }
   ```
   Copy the `_id` from response

2. **Create a Slot:**
   ```
   POST /slots
   { "doctorId": "<doctor_id>", "time": "10:00 AM", "maxCapacity": 5 }
   ```
   Copy the `_id` from response

3. **Book Tokens:**
   ```
   POST /tokens/book
   { 
     "patientName": "Patient 1", 
     "doctorId": "<doctor_id>", 
     "slotId": "<slot_id>", 
     "source": "WALKIN" 
   }
   ```

4. **View Queue:**
   ```
   GET /tokens/queue/<slot_id>
   ```

---

## ⚠️ Important Notes

- Server runs on **port 3000**
- MongoDB connection: `mongodb://127.0.0.1:27017/opdtoken`
- Make sure MongoDB is running before testing
- Emergency tokens can be created even when slot is full (`isOverflow: true`)
- Queue is sorted by: `isOverflow` (desc), `priorityScore` (desc), `createdAt` (asc)
