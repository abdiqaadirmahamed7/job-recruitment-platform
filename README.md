# CareerConnect — Full Stack Job Recruitment Platform

CareerConnect is a web-based job recruitment platform that connects job seekers with employers. It allows candidates to explore job opportunities and submit applications, while employers can publish vacancies, review applications, and manage recruitment activities through a dedicated dashboard.

The platform is developed using HTML, CSS, JavaScript, Node.js, Express.js, and MySQL.

## Features

### Job Seekers
- Browse available job vacancies.
- Search for job opportunities.
- View job descriptions and company information.
- Submit applications with personal details and cover letters.

### Employers
- Register employer accounts.
- Secure employer login using password hashing and JWT authentication.
- Publish new job vacancies.
- Access a dedicated employer dashboard.
- View applications submitted to their vacancies.
- Review candidate information and cover letters.
- Update application statuses:
  - Pending
  - Reviewed
  - Accepted
  - Rejected
- Access only applications associated with their own job listings.
  
    ## Screenshots

### Homepage
![Homepage](screenshots/homepage.png)

### Employer Dashboard
![Employer Dashboard](screenshots/employer-dashboard.png)

### Login Page
![Login](screenshots/Login.png)

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Database Driver | MySQL2 |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcryptjs |
| Development Tools | Visual Studio Code, XAMPP, Git, GitHub |

## Project Structure

```text
job-recruitment-platform/
│
├── frontend/
│   ├── index.html
│   ├── employer.html
│   ├── login.html
│   ├── register.html
│   ├── style.css
│   ├── script.js
│   ├── employer.js
│   └── auth-client.js
│
├── backend/
│   ├── server.js
│   ├── db.js
│   ├── middleware/
│   │   └── auth.js
│   └── routes/
│       ├── jobs.js
│       ├── applications.js
│       └── auth.js
│
├── database/
│   └── schema.sql
│
├── .env
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd job-recruitment-platform
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure MySQL

- Start MySQL using XAMPP.
- Create a database named `job_platform`.
- Import the SQL file from `database/schema.sql` using phpMyAdmin.
- Ensure the database contains the required jobs, applications, and employers tables, including the employer ownership relationship.

### 4. Configure Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=job_platform
JWT_SECRET=your_secure_generated_secret
```

Use your own database credentials and generate a private JWT secret.

### 5. Start the Backend

```bash
npm run dev
```

The API will run at:

```text
http://localhost:5000
```

### 6. Open the Frontend

Open `frontend/index.html` using Visual Studio Code Live Server.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register employer |
| POST | `/api/auth/login` | Employer login |

### Jobs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs` | Retrieve job listings |
| POST | `/api/jobs` | Publish a new job (authenticated) |

### Applications

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/applications` | Submit an application |
| GET | `/api/applications` | Retrieve employer's applications (authenticated) |
| PATCH | `/api/applications/:id/status` | Update application status (authenticated) |

## Security Features

- Password hashing using bcryptjs.
- JWT-based employer authentication.
- Protected employer API endpoints.
- Employer-specific application access.
- Parameterized SQL queries to help prevent SQL injection.

**Note:** This is a portfolio MVP. Additional production security measures, including secure cookie-based authentication, rate limiting, HTTPS, and comprehensive input validation, are still recommended.

## Future Improvements

- Employer job editing and deletion.
- Candidate accounts and application tracking.
- CV and résumé uploads.
- Advanced job filtering.
- Email notifications.
- Improved administrative reporting.

## Author

**Abdulkadir Mohamed Osman**

B.Sc. Computer Science

GitHub: https://github.com/abdiqaadirmahamed7

---

Developed as a Full Stack Web Development Portfolio Project.
