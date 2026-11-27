# sms-mobile

Expo (React Native) app that scans a student's ID QR code and looks them up against `sms-be`.

## Setup

```bash
npm install
npm start
```

Then press `i` (iOS simulator), `a` (Android emulator), or scan the QR with Expo Go on a physical device.

Configure the API base URL in `.env`:

```
EXPO_PUBLIC_API_URL=http://localhost:3000
```

- iOS simulator: `http://localhost:3000` works as-is.
- Android emulator: use `http://10.0.2.2:3000` instead of `localhost`.
- Physical device: use your machine's LAN IP, e.g. `http://192.168.1.20:3000` (the device and `sms-be` must be on the same network).

## Flow

1. Log in with an `sms-be` account (same credentials as `sms-fe`).
2. Grant camera access when prompted.
3. Point the camera at a student's ID QR code (generated from `sms-fe`'s "Generate ID" button).
4. On a match, the student's name, student ID, grade, year/section, and email are shown.
5. On no match (or a network error), an error message is shown instead.
6. Tap "Scan again" to continue scanning — the session stays logged in until you tap "Log out".

Looks up students via `GET /students/lookup/:studentId`, which requires the same Bearer token as the rest of the API.
