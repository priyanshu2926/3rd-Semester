# 🐝 EventHive – College Event Management System

EventHive is a full-stack web application designed to simplify the management of college events, student registrations, club activities, and attendance through a centralized digital platform.

The platform provides separate dashboards for Students, Club Organizers, and Administrators with role-based access control.

## 🚀 Features

### Student
- User registration and login
- Browse and search upcoming events
- Individual and team event registration
- Cancel event registrations
- View personal dashboard
- Event calendar
- Notifications and updates
- Profile management

### Club Organizer
- Create, update, and delete events
- Manage event registrations
- Track participant attendance
- Manage club profiles
- View event analytics
- Monitor event capacity

### Administrator
- Manage student and club accounts
- Approve club organizer accounts
- Create and manage clubs
- Manage all events
- Monitor registrations and attendance
- View platform analytics

## 🛠️ Technology Stack

| Technology | Purpose |
|------------|---------|
| React.js | Frontend development |
| CSS3 | Styling and responsive design |
| Vite | Frontend development and build tool |
| Node.js | Backend runtime environment |
| Express.js | Backend framework |
| MongoDB | NoSQL database |
| JWT | User authentication |
| Scrypt | Password hashing |
| React Router | Page navigation |
| Motion | UI animations |
| Lucide React | Icons |

## 📂 Project Structure

```text
eventhive/
│
├── backend/
│   ├── server.js
│   ├── db.js
│   ├── events.js
│   ├── admin.js
│   ├── test.js
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
│
├── public/
│   └── images/
│
├── src/
│   ├── main.jsx
│   ├── Account.jsx
│   ├── Calendar.jsx
│   ├── Inbox.jsx
│   ├── api.js
│   ├── data.js
│   ├── style.css
│   └── updates.css
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Prerequisites

Install the following software on your system.

- Node.js 24
- npm
- MongoDB Community Server or MongoDB Atlas
- Visual Studio Code (recommended)
- Git (optional)

### 2. Clone the Repository

```bash
git clone https://github.com/your-username/eventhive.git
```

Replace `your-username` with your GitHub username.

```bash
cd eventhive
```

Alternatively, download and extract the project ZIP file.

### 3. Install Dependencies

Run the following command from the main project directory.

```bash
npm run setup
```

This command installs frontend and backend dependencies and builds the React application.

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` folder using `.env.example` as a reference.

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/eventhive
JWT_SECRET=replace_with_your_generated_secret
ADMIN_EMAIL=admin@eventhive.local
SEED_EVENTS=true
```

Generate a random JWT secret using the following command.

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Copy the generated value into `JWT_SECRET`.

Ensure MongoDB is running before starting the application.

> Never upload your `.env` file or database credentials to GitHub.

### 5. Create an Administrator Account

```bash
npm run admin
```

The administrator email and randomly generated password will appear in the terminal.

Save these credentials privately.

### 6. Start the Application

```bash
npm start
```

Open the following URL in your browser.

http://localhost:5000

## 💻 Development Mode

To develop the frontend and backend simultaneously, open two terminals in the main project directory.

### Terminal 1 – Backend

```bash
npm start
```

### Terminal 2 – Frontend

```bash
npm run dev
```

The frontend development server usually runs at:

http://localhost:5173

The backend runs at:

http://localhost:5000

Vite forwards API requests to the Express backend.

## 📜 Available Commands

| Command | Description |
|---------|-------------|
| `npm run setup` | Install dependencies and build the frontend |
| `npm start` | Start the Express server and serve the built frontend |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the frontend for production |
| `npm run preview` | Preview the frontend build |
| `npm run admin` | Create an administrator account |
| `npm test --prefix backend` | Run backend integration tests |

To stop a running server, press `Ctrl + C` in the terminal.

## 🗄️ Database Structure

EventHive uses MongoDB to store application data.

| Collection | Description |
|------------|-------------|
| users | User accounts, roles and authentication details |
| events | Event details, registrations and attendance |
| clubs | Club information and profiles |
| messages | User notifications |
| setup | Initial database setup information |

Registrations are stored as embedded documents inside their respective events.

## 🔐 Authentication and Security

- JWT-based authentication
- HTTP-only authentication cookies
- Password hashing using Scrypt
- Role-based access control
- Login rate limiting
- Server-side input validation
- Duplicate registration prevention
- Event capacity validation
- Administrator approval for club accounts

## 🌐 API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/login` | Login to an account |
| POST | `/api/auth/logout` | Logout from an account |
| PATCH | `/api/profile` | Update user profile |

### Events

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/state` | Fetch available application data |
| POST | `/api/events` | Create an event |
| PUT | `/api/events/:id` | Update an event |
| DELETE | `/api/events/:id` | Delete an event |

### Registrations and Attendance

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/events/:id/bookings` | Register for an event |
| DELETE | `/api/events/:id/bookings/:booking` | Cancel registration |
| PATCH | `/api/events/:id/bookings/:booking` | Update attendance |

### Clubs and Administration

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/clubs` | Create a club |
| PUT | `/api/clubs/mine` | Update club profile |
| PATCH | `/api/users/:id` | Approve or reassign club accounts |
| DELETE | `/api/users/:id` | Remove a user |
| PATCH | `/api/inbox` | Update notification status |

## 👥 User Roles and Permissions

| Feature | Student | Club | Admin |
|---------|:-------:|:----:|:-----:|
| Browse events | ✅ | ✅ | ✅ |
| Register for events | ✅ | ❌ | ❌ |
| Create events | ❌ | ✅ | ✅ |
| Manage own club events | ❌ | ✅ | ✅ |
| Manage all events | ❌ | ❌ | ✅ |
| Mark attendance | ❌ | ✅ | ✅ |
| View event analytics | ❌ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| Create clubs | ❌ | ❌ | ✅ |
| Approve club accounts | ❌ | ❌ | ✅ |

## 🧪 Testing

Run the backend integration tests using:

```bash
npm test --prefix backend
```

The tests require a local MongoDB server running on port 27017.

The testing process covers:

- User authentication
- Duplicate account prevention
- Role-based permissions
- Club account approval
- Event registration and cancellation
- Attendance management
- Event capacity handling
- Profile updates and logout

## 🔮 Future Enhancements

- Online payment gateway integration
- QR code-based attendance
- Email verification
- Forgot password functionality
- Automated event reminders
- Certificate generation
- Real-time notifications using Socket.IO
- Event feedback and rating system
- Google Calendar integration

## 📝 Current Limitations

- Payment processing is simulated.
- Notifications require a refresh to display changes made by other users.
- Email verification and password recovery are currently unavailable.

## 🎯 Project Objective

The main objective of EventHive is to digitalize the traditional college event management process, reduce manual paperwork, improve communication between students and organizers, and provide an efficient platform for managing campus activities.

## 👨‍💻 Author

**Priyanshu**

Full Stack Development Project

---

Made with ❤️ using the MERN Stack.