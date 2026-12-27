# Architecture

## Frontend

The browser app is a React + TypeScript + Vite SPA.

- `app` composes the application.
- `features/personal-greetings` owns the greeting workflow.
- `services` performs the HTTP request to the Edge Function.
- `hooks` owns request state and error state.
- `components` contains focused presentational components.
- `config` reads public build-time variables.
- `lib` contains reusable SDK clients.

The browser never reads the greeting table directly and never receives a service-role key.

## Greeting request flow

1. User enters recipient name, access code, and a tone.
2. The page calls `useGreeting`.
3. The hook calls `greetingService`.
4. The service sends a POST request to the Preview Edge Function.
5. The Edge Function validates the input and reads one active record from `preview_new_year_greetings`.
6. The response is rendered in `GreetingCard`.

## Tone values

`surprise`, `heartfelt`, `cheerful`, `inspirational`, and `reflective`.

Surprise is a dedicated pool, not a random alias for another tone.

## Backend boundaries

The function source is in `supabase/functions/personal-new-year-greeting-preview`. Shared validation and message composition are separate modules under `_shared`.

The existing Christmas function and its database remain out of scope.
