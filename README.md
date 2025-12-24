<<<<<<< HEAD
# Data Access Platform

A secure platform that enables Data Owners to share their personal data with Data Consumers through a consent-based access control system. The platform ensures privacy, security, and auditability of all data access operations.

## Project Overview

The Data Access Platform addresses the growing need for secure, consent-based data sharing in the digital economy. It provides a robust solution where:

- **Data Owners** can store and manage their personal data records
- **Data Consumers** can discover and request access to relevant data
- **Consent Management** ensures all data access is authorized and auditable
- **Security** protects sensitive information through role-based access control

### Key Features

- **JWT-based Authentication** with role-based access control
- **Flexible Data Storage** using JSONB for dynamic data structures
- **Consent Lifecycle Management** (Request → Approve/Reject → Access)
- **Audit Logging** for all data access operations
- **Data Discovery** through search functionality
- **Security Middleware** with input validation and error handling

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend│    │  Express Backend │    │   SQLite DB     │
│                 │    │                 │    │                 │
│ • Login/Register│◄──►│ • Auth Routes   │◄──►│ • Users         │
│ • Owner Dashboard│    │ • User Routes   │    │ • Records       │
│ • Consumer Dash │    │ • Record Routes  │    │ • Consents      │
│ • API Integration│    │ • Consent Routes │    │ • Audit Logs   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Architecture Components

- **Frontend**: Single-page React application with routing
- **Backend**: RESTful API server with middleware stack
- **Database**: SQLite for development (easily replaceable with PostgreSQL/MySQL)
- **Authentication**: Stateless JWT tokens with role-based permissions
- **Security**: Helmet.js for security headers, CORS configuration

## Tech Stack & Design Decisions

### Backend
- **Node.js + Express**: Chosen for its lightweight nature, extensive ecosystem, and excellent performance for I/O operations. Express provides a minimal framework that doesn't impose opinions while offering powerful routing and middleware capabilities.
- **SQLite**: Selected over PostgreSQL for development simplicity. SQLite requires no separate database server, making local development frictionless. The schema is designed to be easily migratable to PostgreSQL for production.
- **JWT Authentication**: Stateless authentication that scales well and doesn't require server-side sessions. Provides secure, role-based access control.
- **bcryptjs**: Industry-standard password hashing for security.
- **express-validator**: Server-side input validation to prevent malicious data and ensure data integrity.

### Frontend
- **React**: Component-based architecture enables reusable UI elements and efficient state management. React's virtual DOM provides excellent performance for dynamic interfaces.
- **React Router**: Client-side routing for single-page application navigation without full page reloads.
- **Axios**: Promise-based HTTP client for clean API integration with automatic JSON transformation.

### Why This Tech Stack?

1. **Full-Stack JavaScript**: Eliminates context switching between languages, improving developer productivity
2. **Lightweight & Fast**: Minimal dependencies reduce bundle size and startup time
3. **Scalable Architecture**: Clean separation of concerns between frontend, backend, and database
4. **Security-First**: Built-in security middleware and best practices
5. **Developer Experience**: Hot reloading, comprehensive error handling, and easy debugging

## API Endpoints

### Authentication
```
POST /api/auth/register  - User registration
POST /api/auth/login     - User authentication
```

### Users (Authenticated)
```
GET  /api/users/profile  - Get user profile
PUT  /api/users/profile  - Update user profile
```

### Records (Role-based Access)
```
POST /api/records        - Create/update data record (Owners only)
GET  /api/records/my     - Get own record (Owners only)
GET  /api/records/search - Search records (Consumers only)
GET  /api/records/accessible - Get accessible records (Consumers only)
GET  /api/records/:id    - Get specific record (Approved consumers only)
```

### Consents (Authenticated)
```
POST /api/consents/request     - Request access to a record
GET  /api/consents/my-requests - Get user's access requests
GET  /api/consents/pending     - Get pending requests (Owners only)
PUT  /api/consents/:id/approve - Approve access request (Owners only)
PUT  /api/consents/:id/reject  - Reject access request (Owners only)
```

### Health Check
```
GET /health - Server health status
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('owner', 'consumer')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Records Table
```sql
CREATE TABLE records (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    data JSONB NOT NULL, -- Flexible JSON data storage
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Consents Table
```sql
CREATE TABLE consents (
    id SERIAL PRIMARY KEY,
    consumer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    record_id INTEGER REFERENCES records(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'revoked')),
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_at TIMESTAMP NULL,
    rejected_at TIMESTAMP NULL,
    revoked_at TIMESTAMP NULL,
    UNIQUE(consumer_id, record_id) -- One consent per consumer-record pair
);
```

### Audit Logs Table
```sql
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    target_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    record_id INTEGER REFERENCES records(id) ON DELETE SET NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    details JSONB -- Additional context for the action
);
```

### Schema Design Decisions

1. **JSONB for Data Storage**: Allows flexible, schema-less data storage while maintaining queryability
2. **Normalized Relationships**: Proper foreign key constraints ensure data integrity
3. **Audit Trail**: Immutable logs track all system activities for compliance
4. **Unique Consent Constraint**: Prevents duplicate access requests for the same data
5. **Role-based Design**: Clear separation between data owners and consumers

## Consent Lifecycle

The platform implements a comprehensive consent management workflow:

### 1. Data Discovery
- Consumers search for available data records using keywords
- Results show record metadata (owner, description) without exposing actual data

### 2. Access Request
- Consumer submits formal access request for specific record
- System creates consent record with "pending" status
- Owner receives notification of new request

### 3. Consent Decision
- Owner reviews request details and requester information
- Owner can approve or reject the request
- Status updates trigger notifications and audit logging

### 4. Data Access
- Approved consumers gain read-only access to the specific record
- Access is time-limited and can be revoked by the owner
- All access attempts are logged for audit purposes

### 5. Consent Management
- Owners can view all their consent requests and their statuses
- Consumers can track their request history
- Both parties can view audit logs of data access

## Security Decisions

### Authentication & Authorization
- **JWT Tokens**: Stateless authentication with configurable expiration
- **Role-based Access Control**: Strict separation between owner and consumer permissions
- **Password Security**: bcrypt hashing with salt rounds for secure storage

### Data Protection
- **Input Validation**: Server-side validation prevents injection attacks
- **CORS Configuration**: Restricts cross-origin requests to allowed domains
- **Security Headers**: Helmet.js provides comprehensive security headers

### Access Control
- **Record Ownership**: Users can only access their own data or approved consents
- **API Rate Limiting**: Prevents abuse and DoS attacks (can be added)
- **Audit Logging**: All data access operations are tracked immutably

### Privacy Considerations
- **Data Minimization**: Only necessary data is stored and shared
- **Consent Required**: No data access without explicit owner approval
- **Right to Revoke**: Owners can revoke access at any time

## How to Run Locally

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd data-access-platform
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   ```

3. **Frontend Setup**
   ```bash
   cd ../frontend
   npm install
   ```

### Database Setup

The application uses SQLite for development. The database is automatically created when the server starts.

### Running the Application

1. **Start the Backend Server**
   ```bash
   cd backend
   npm start
   ```
   Server will run on `http://localhost:5000`

2. **Start the Frontend (in a new terminal)**
   ```bash
   cd frontend
   npm start
   ```
   Frontend will run on `http://localhost:3000`

### Testing the Application

1. **Register as a Data Owner**
   - Go to `http://localhost:3000`
   - Click "Register" and select "Data Owner" role
   - Create your account

2. **Register as a Data Consumer**
   - Register another account with "Data Consumer" role

3. **Test the Workflow**
   - Owner: Create and manage data records
   - Consumer: Search for records and request access
   - Owner: Approve/reject access requests
   - Consumer: View approved data

### API Testing

You can test the API endpoints using tools like Postman or curl:

```bash
# Health check
curl http://localhost:5000/health

# Register a new user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","role":"owner"}'
```

## Development Notes

- The application is designed for development with SQLite but can be easily migrated to PostgreSQL for production
- All sensitive configuration should be moved to environment variables in production
- Consider adding rate limiting and more comprehensive input validation for production use
- The audit logging system can be extended to integrate with external logging services

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
=======
# -B2B-SaaS-platform
WE are building a secure B2B SaaS platform where users control access to their personal data shared with organizations
>>>>>>> 3b8a92be8a4dac3078b2c89653431173102bbf80
