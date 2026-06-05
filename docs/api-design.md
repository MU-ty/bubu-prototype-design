# Bubu API Design (MVP)

Base URL: `http://127.0.0.1:3000/api/v1`

## Auth
- POST `/auth/register` — teacher or student
- POST `/auth/login` — `{ account, password, deviceType: teacher|student }`
- GET `/me` — current user profile

## Questions (teacher)
- GET `/questions` — list with filters
- GET `/questions/{id}`

## Homework (teacher)
- GET `/homeworks?status=draft|published_reviewing|review_pending`
- POST `/homeworks` — create draft
- PUT `/homeworks/{id}/questions?mode=replace`
- POST `/homeworks/{id}/publish`
- GET `/homeworks/{id}/submissions`
- POST `/homeworks/{id}/reviews/batch-auto`

## Homework (student)
- GET `/student/homework`
- GET `/student/homework/{id}`
- POST `/student/homework/submit`
- GET `/student/homework/{id}/result`

## Courseware (teacher)
- GET `/coursewares`
- POST `/coursewares` — save deck JSON
- POST `/coursewares/import/upload`

## Whiteboard (teacher JWT)
- POST `/api/whiteboard/teachers/login`
- GET `/api/whiteboard/cloud/resources`
- POST `/api/whiteboard/courseware/{id}/page`
- POST `/api/whiteboard/practices/{id}/push`

## WebSocket
- `/ws/v1/sessions/{sessionId}?token=...&clientId=...`

Events: `page_changed`, `practice_push`, `pong`
