# Authentication & authorization flow

## Login
```
auth.html ─ POST /auth/login {email,password} ─► { access_token, user }
          └─ setSession(): localStorage["ssp.token"] = access_token, ["ssp.user"] = user (cache)
          └─ redirect → ?next=<same-site page>  or  HOME_BY_ROLE[user.role]
```
Register = `POST /auth/register` then an automatic login.

## Every protected page
```
initPage({ roles:["Student"] })
  └─ requireRole():
       no/expired token  → auth.html?next=<current page>
       wrong role        → that role's dashboard
       ok                → page loads and calls the API with  Authorization: Bearer <token>
```
`isTokenExpired()` reads `exp` from the JWT payload (decoded, **not verified** — the FE can't and shouldn't verify signatures).

## When the backend says 401
`api.js` → `clearSession()` + redirect to `auth.html?next=…`. (Applies to protected calls only, not to the login call itself.)

## Roles → home pages
| Role | Home | Allowed pages |
|---|---|---|
| Student | `student-dashboard.html` | student-*, public pages |
| Provider | `provider-dashboard.html` | provider-dashboard, add-scholarship, applicants, public |
| Admin | `admin-dashboard.html` | admin-dashboard, public |

## localStorage keys (prefix `ssp.`)
| Key | Content |
|---|---|
| `ssp.token` | JWT |
| `ssp.user` | cached `user` object (display only; refreshed by `GET /auth/me` where it matters, e.g. provider verification) |
| `ssp.lang` | `ar` / `en` |
| `ssp.mockDb` | mock database (only in mock mode) — clear it to reset demo data |

## Logout
`logout()` clears token + user and goes to `index.html`. No backend call (stateless JWT). If the backend adds a token blacklist, add the call in `auth.js → logout()`.

## What the backend must guarantee
The FE guard is **cosmetic**. Real protection = role Dependencies + ownership checks on the server (see `API_CONTRACT.md §9`).
