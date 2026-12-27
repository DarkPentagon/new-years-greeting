# Deployment checklist

## Netlify site configuration

- Build command: `npm run build`
- Publish directory: `dist`
- Node: 20
- Connect GitHub repository: `DarkPentagon/new-years-greeting`
- Deploy branch: `main`
- Enable Deploy Previews for pull requests.

## Required site environment variables

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_NEW_YEAR_GREETING_FUNCTION_URL`

Only the Supabase publishable/anon key belongs in the frontend. Never configure a service-role key as a `VITE_*` variable.

## Before Production approval

- [ ] Netlify Deploy Preview builds successfully.
- [ ] All five tone selections return greetings from their own pools.
- [ ] Surprise uses the Surprise pool.
- [ ] Invalid access code and blank name show useful errors.
- [ ] Copy and Share work on Android and desktop.
- [ ] Layout is checked at narrow mobile, tablet, and desktop widths.
- [ ] No Christmas text or Christmas endpoint appears in the personal New Year flow.
- [ ] Supabase function logs show no unexpected errors.
- [ ] User explicitly approves Production release.

No production deploy is authorized by this checklist or by a successful preview build.
