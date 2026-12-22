# ScholarStep – Scholarship Management System

A full-stack web app for submitting and reviewing scholarship requests.
Students fill in a multi-step form and upload documents; admins review and approve or reject them.
The interface is in Hebrew (RTL).

## Features

**Students**
- Sign up and log in with an Israeli ID number, including check-digit validation
- Multi-step form that saves a draft between steps
- Upload of ID, study and bank documents (JPG, PNG or PDF, up to 5MB)
- Request status and history from previous years

**Admins**
- List of waiting requests with filtering and sorting
- Full request details, including the attached documents
- Approve or reject a request

## Screenshots

All names and details are made up.

![Home page](docs/screenshots/home.png)

| Request form | Request status |
|---|---|
| ![Request form](docs/screenshots/request-form.png) | ![Request status](docs/screenshots/status.png) |

| Admin: waiting requests | Admin: request details |
|---|---|
| ![Waiting requests](docs/screenshots/admin-list.png) | ![Request details](docs/screenshots/admin-details.png) |

## Security

- JWT access and refresh tokens in HTTP-only cookies, passwords hashed with bcrypt
- Every request is checked for ownership or admin role on the server
- Documents are stored privately and opened with signed links that expire after 5 minutes
- Documents cannot be replaced after a request is submitted
- Login attempts are rate limited

## Tech Stack

| | |
|---|---|
| **Client** | React 19, Redux Toolkit, React Router, Axios, Tailwind CSS |
| **Server** | Node.js, Express 5, Mongoose, JWT, Multer |
| **Storage** | MongoDB, Cloudinary |
| **Tests** | Node test runner, Jest |

## Getting Started

You need Node.js 20.19 or later, a running MongoDB and a free Cloudinary account.

**Server** – copy `server/.env.example` to `server/.env`, fill it in, then:

```bash
cd server
npm ci
npm start
```

**Client** – in a second terminal:

```bash
cd client
npm ci
npm start
```

The site opens at http://localhost:3000.

New users are students. To make a user an admin, set `role` to `admin` in the `users` collection.

## Tests

```bash
cd server && npm test
cd client && npm test
```

The server tests need MongoDB on `127.0.0.1:27017`. They use a temporary database and a Cloudinary mock.
They cover validation, permissions, login and document handling, not the full interface.

## Project Structure

```
client/src/project2026   React app: features, redux, services, hooks
server/api               Express API: routes, controllers, middlewares, models
server/tests             Server tests
```

## Known Limitations

- The appeal button on a rejected request is a demo and does not send anything yet.
