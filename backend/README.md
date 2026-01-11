# English Learning Platform - Backend API

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- MySQL (v8 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create MySQL database:
```bash
mysql -u root -p < database_schema.sql
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Start development server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- POST `/api/auth/register` - Register new user
- POST `/api/auth/login` - Login user
- GET `/api/auth/profile` - Get user profile
- PUT `/api/auth/profile` - Update user profile

### Modules
- GET `/api/modules` - Get all modules
- GET `/api/modules/:id` - Get module by ID
- POST `/api/modules` - Create module (Admin)
- PUT `/api/modules/:id` - Update module (Admin)
- DELETE `/api/modules/:id` - Delete module (Admin)

### Lessons
- GET `/api/lessons/:id` - Get lesson by ID
- POST `/api/lessons` - Create lesson (Admin)
- PUT `/api/lessons/:id` - Update lesson (Admin)
- DELETE `/api/lessons/:id` - Delete lesson (Admin)

### Media
- GET `/api/media` - Get all media
- GET `/api/media/:id` - Get media by ID
- GET `/api/media/type/:type` - Get media by type
- POST `/api/media/upload` - Upload single file (Admin)
- POST `/api/media/upload-multiple` - Upload multiple files (Admin)
- PUT `/api/media/:id` - Update media (Admin)
- DELETE `/api/media/:id` - Delete media (Admin)

### Vocabulary
- GET `/api/vocabulary` - Get all vocabulary
- GET `/api/vocabulary/:id` - Get vocabulary by ID
- GET `/api/vocabulary/my-vocabulary` - Get user's vocabulary
- GET `/api/vocabulary/stats` - Get vocabulary statistics
- POST `/api/vocabulary` - Create vocabulary (Admin)
- POST `/api/vocabulary/add` - Add vocabulary to learning list
- PUT `/api/vocabulary/:id` - Update vocabulary (Admin)
- PUT `/api/vocabulary/status/:vocabularyId` - Update vocabulary status
- DELETE `/api/vocabulary/:id` - Delete vocabulary (Admin)

### Exercises
- GET `/api/exercises` - Get all exercises
- GET `/api/exercises/:id` - Get exercise by ID
- GET `/api/exercises/history` - Get user exercise history
- POST `/api/exercises` - Create exercise (Admin)
- POST `/api/exercises/:exerciseId/submit` - Submit exercise answer
- PUT `/api/exercises/:id` - Update exercise (Admin)
- DELETE `/api/exercises/:id` - Delete exercise (Admin)

### Progress
- GET `/api/progress` - Get user progress
- GET `/api/progress/dashboard` - Get dashboard statistics
- GET `/api/progress/weekly` - Get weekly progress
- GET `/api/progress/category/:category` - Get progress by category
- GET `/api/progress/lessons` - Get user lessons
- PUT `/api/progress/lesson/:lessonId` - Update lesson progress

### Users
- GET `/api/users` - Get all users (Admin)
- GET `/api/users/:id` - Get user by ID
- PUT `/api/users/:id` - Update user
- PUT `/api/users/:id/password` - Change password
- POST `/api/users/profile-image` - Upload profile image
- DELETE `/api/users/:id` - Delete user (Admin)

## Default Admin Credentials
- Email: admin@english-platform.com
- Password: admin123

**Note**: Change these credentials in production!