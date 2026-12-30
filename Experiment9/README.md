# MongoDB + Express Student API

This project implements MongoDB Experiments 7–10 using `studentDB.students`.

## Project structure

```text
Experiment7/Experiment7.js  # MongoDB connection check
Experiment8/Experiment8.js  # Insert, find, update, and delete operations
Experiment9/
  Experiment9.js            # Express REST API
  package.json
  .env.example
  .gitignore
README.md
```

## Prerequisites

- Node.js 18 or later
- npm
- MongoDB Community Server running on port 27017 or a MongoDB Atlas cluster

## Setup

```bash
cd Experiment9
npm install
cp .env.example .env
npm start
```

On Windows PowerShell, copy the example file with:

```powershell
Copy-Item .env.example .env
```

Set `MONGODB_URI` to your Atlas connection string when not using local MongoDB.

## Run experiments

```bash
npm run experiment7
npm run experiment8
npm start
```

Experiment 8 resets the `students` collection, inserts five records, finds students older than 20, updates one age with `$set`, and deletes one student.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/students` | Add a student |
| GET | `/students` | Retrieve all students |
| PUT | `/students/:id` | Update a student by ID |
| DELETE | `/students/:id` | Delete a student by ID |

Example request:

```json
POST /students
{
  "name": "Test Student",
  "age": 21,
  "course": "B.Tech CSE"
}
```

## GitHub

Create a repository, add the remote, and push:

```bash
git remote add origin https://github.com/<username>/<repository>.git
git add .
git commit -m "Add MongoDB Express experiments"
git push -u origin main
```
