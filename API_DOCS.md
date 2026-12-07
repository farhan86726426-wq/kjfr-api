# Karye-Hasana-Foundation-Roumari (KJFR) — Frontend API Documentation

**Base URL (Local Dev)**: `http://localhost:3000/api/v1`  
**Swagger UI (Dev / `SWAGGER_ENABLED=true`)**: `http://localhost:3000/api/v1/docs`  
**Realtime Socket.IO Namespace**: `/realtime`

---

## 1. Response Format & Error Handling

### Standard Success Response
```json
{
  "success": true,
  "message": "Data retrieved successfully",
  "data": {},
  "meta": null
}
```
When paginated, `meta` contains:
```json
{
  "page": 1,
  "limit": 10,
  "totalItems": 25,
  "totalPages": 3,
  "hasNextPage": true,
  "hasPreviousPage": false
}
```

### Standard Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["amount must be a positive decimal with up to 2 decimal places"]
}
```

Every HTTP response also includes `X-Request-Id` header for request tracing.

---

## 2. Authentication, Cookies & CSRF (Admin Dashboard)

There is **only one role**: `SUPER_ADMIN` (no public registration or customer login).

### How Cookie Auth + CSRF Works
1. Call `POST /api/v1/admin/auth/login` with `{ "email": "...", "password": "..." }` and `credentials: "include"` (`withCredentials: true`).
2. The backend sets 3 cookies:
   - `rjf_access_token` (`HttpOnly`, short-lived ~15m)
   - `rjf_refresh_token` (`HttpOnly`, path `/api/v1/admin/auth`, 7d)
   - `rjf_csrf_token` (readable cookie, also returned in response body as `data.csrfToken`)
3. For **all** state-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) on `/admin/**` (including `/admin/auth/refresh` and `/admin/auth/logout`):
   - Always send `credentials: "include"`
   - Always send header `X-CSRF-Token: <csrfToken>` (matching the `rjf_csrf_token` cookie).
4. On `401 Unauthorized`, call `POST /api/v1/admin/auth/refresh` (with `credentials: "include"` and `X-CSRF-Token`), save the new `data.csrfToken`, and retry the original request.

### Auth Endpoints

| Method | Path | Auth | Body / Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/admin/auth/login` | Public (Rate-limited) | `{ email, password }` | Login Super Admin; sets cookies & returns `{ admin, csrfToken, accessTokenExpiresIn }` |
| `POST` | `/admin/auth/refresh` | Refresh Cookie + CSRF | — | Rotates refresh token; detects reuse & revokes family |
| `POST` | `/admin/auth/logout` | `SUPER_ADMIN` + CSRF | — | Revokes current session & clears cookies |
| `GET` | `/admin/auth/me` | `SUPER_ADMIN` | — | Returns current Super Admin profile |
| `GET` | `/admin/auth/sessions` | `SUPER_ADMIN` | — | Lists active sessions `{ id, userAgent, ipAddress, createdAt, expiresAt, isCurrent }` |
| `DELETE` | `/admin/auth/sessions/:id` | `SUPER_ADMIN` + CSRF | `id` (UUID) | Revokes a specific session |

---

## 3. Public Website Endpoints (No Auth Required)

### Health
- `GET /api/v1/health` → `{ status: "ok", database: "up", timestamp }`

### Hero Section
- `GET /api/v1/public/hero`
  - Returns singleton active & published hero (`headingBn`, `headingEn`, `subtitle`, `description`, `imageUrl`, `primaryButtonText`, `primaryButtonUrl`, `secondaryButtonText`, `secondaryButtonUrl`, `updatedAt`), or `data: null` if inactive/unpublished.

### Donation Funds
- `GET /api/v1/public/donation-funds`
  - Query: `page`, `limit`, `search`, `sortBy` (`displayOrder | createdAt | title | targetAmount`), `sortOrder` (`ASC | DESC`), `donationEnabled` (`true | false`).
  - Use `?donationEnabled=true` for the donation form dropdown.
- `GET /api/v1/public/donation-funds/featured?limit=4`
  - Returns up to **4** active, published, featured funds with `verifiedRaisedAmount` (calculated from `APPROVED` donations only).
- `GET /api/v1/public/donation-funds/:slug`
  - Single active & published fund details.

### Manual Payment Methods & Donation Submission Workflow
1. **Fetch active payment methods**:
   - `GET /api/v1/public/payment-methods`
2. **Fetch payment instructions for selected method**:
   - `GET /api/v1/public/payment-methods/:id`
   - Returns `{ id, type, name, accountNumber, accountHolderName, bankName, branchName, routingNumber, instructions, additionalNotes, logoUrl, displayOrder }`.
3. **Optional — Upload payment proof screenshot**:
   - `POST /api/v1/public/uploads/payment-proof` (`multipart/form-data`, field `file`, max `5MB`, JPEG/PNG/WebP/GIF, rate-limited 10/min)
   - Returns `{ key, url, mimeType, size }`.
4. **Submit manual donation**:
   - `POST /api/v1/public/donations` (rate-limited 10/min)
   - Body:
     ```json
     {
       "fundId": "uuid",
       "paymentMethodId": "uuid",
       "donorName": "Optional Name",
       "donorMobile": "01712345678",
       "amount": "1500.00",
       "senderAccountNumber": "01712345678",
       "transactionId": "TRX12345678",
       "paymentScreenshotUrl": "https://...",
       "donorNotes": "Optional note"
     }
     ```
   - Response (`201 Created`): `{ id, fundId, paymentMethodId, amount, status: "PENDING", createdAt }`.
   - Duplicate `(paymentMethodId, transactionId)` submissions return `409 Conflict`.

### Beneficiary Impact Stories
- `GET /api/v1/public/beneficiary-stories/featured?limit=4` (up to 4)
- `GET /api/v1/public/beneficiary-stories` (Query: `page`, `limit`, `search`, `sortBy`, `sortOrder`)
- `GET /api/v1/public/beneficiary-stories/:slug`
- Note: `beneficiaryName`, `coverImageUrl`, and `additionalImages` are only exposed if `hasConsent` was verified.

### Activities
- `GET /api/v1/public/activities` (Query: `page`, `limit`, `search`, `status` [`ONGOING | COMPLETED | UPCOMING`], `sortBy`, `sortOrder`; excludes `ARCHIVED` & unpublished)
- `GET /api/v1/public/activities/ongoing` (Query: `page`, `limit`)
- `GET /api/v1/public/activities/:slug`

### Advisors
- `GET /api/v1/public/advisors` (Query: `page`, `limit`, `search`, `sortBy`, `sortOrder`; all active & published advisors)
- `GET /api/v1/public/advisors/featured?limit=4` (up to 4)
- `GET /api/v1/public/advisors/:slug`

### Volunteer Members
- `GET /api/v1/public/volunteer-members` — Returns published volunteer members ordered by display order.

---

## 4. Admin Dashboard Endpoints (`SUPER_ADMIN` Auth + CSRF on Mutations)

### Dashboard Summary
- `GET /api/v1/admin/dashboard/summary`
  - Returns `{ totalDonationsSubmitted, totalApprovedDonations, totalPendingDonations, totalRejectedDonations, totalVerifiedDonationAmount, totalDonationFunds, totalActivities, totalAdvisors, totalBeneficiaryStories }`.

### Hero Management
- `GET /api/v1/admin/hero`
- `PATCH /api/v1/admin/hero` — Body: `{ headingBn, headingEn?, subtitle?, description?, imageUrl?, primaryButtonText?, primaryButtonUrl?, secondaryButtonText?, secondaryButtonUrl?, isActive?, isPublished? }`

### Donation Funds Management
- `GET /api/v1/admin/donation-funds` (Query: `page`, `limit`, `search`, `sortBy`, `sortOrder`, `isActive`, `isPublished`, `isDonationEnabled`, `isFeatured`)
- `POST /api/v1/admin/donation-funds` — Body: `{ title, titleEn?, slug?, shortDescription?, descriptionBn, imageUrl?, targetAmount?, displayOrder?, isActive?, isPublished?, isDonationEnabled?, isFeatured? }`
- `GET /api/v1/admin/donation-funds/:id`
- `PATCH /api/v1/admin/donation-funds/:id`
- `DELETE /api/v1/admin/donation-funds/:id`
- `PATCH /api/v1/admin/donation-funds/:id/status` — Body: `{ isActive?, isPublished?, isDonationEnabled?, isFeatured?, displayOrder? }`

### Payment Methods Management
- `GET /api/v1/admin/payment-methods` (Query: `page`, `limit`, `search`, `type`, `isActive`)
- `POST /api/v1/admin/payment-methods` — Body: `{ type: "BKASH"|"NAGAD"|"ROCKET"|"BANK_TRANSFER", name, accountNumber, accountHolderName, bankName?, branchName?, routingNumber?, instructions?, additionalNotes?, logoUrl?, displayOrder?, isActive? }`
- `GET /api/v1/admin/payment-methods/:id`
- `PATCH /api/v1/admin/payment-methods/:id`
- `DELETE /api/v1/admin/payment-methods/:id`
- `PATCH /api/v1/admin/payment-methods/:id/status` — Body: `{ isActive }`

### Manual Donations Verification
- `GET /api/v1/admin/donations` (Query: `page`, `limit`, `search`, `status` [`PENDING|APPROVED|REJECTED`], `fundId`, `paymentMethodId`, `sortBy`, `sortOrder`)
- `GET /api/v1/admin/donations/statistics` — Returns `{ totalSubmitted, totalApproved, totalPending, totalRejected, totalVerifiedAmount, verifiedByFund }`
- `GET /api/v1/admin/donations/:id`
- `PATCH /api/v1/admin/donations/:id/status` — Body: `{ status: "APPROVED" | "REJECTED", adminNotes? }`

### Beneficiary Stories Management
- `GET /api/v1/admin/beneficiary-stories` (Query: `page`, `limit`, `search`, `isActive`, `isPublished`, `isFeatured`)
- `POST /api/v1/admin/beneficiary-stories` — Body: `{ title, slug?, beneficiaryName?, hasConsent?, shortDescription, fullDescription, coverImageUrl?, additionalImages?, assistanceInfo?, assistanceAmount?, isActive?, isPublished?, isFeatured?, displayOrder? }`
  - Note: Publishing with `beneficiaryName`, `coverImageUrl`, or `additionalImages` requires `hasConsent: true`.
- `GET /api/v1/admin/beneficiary-stories/:id`
- `PATCH /api/v1/admin/beneficiary-stories/:id`
- `DELETE /api/v1/admin/beneficiary-stories/:id`
- `PATCH /api/v1/admin/beneficiary-stories/:id/status`

### Activities Management
- `GET /api/v1/admin/activities` (Query: `page`, `limit`, `search`, `status` [`ONGOING|COMPLETED|UPCOMING|ARCHIVED`], `isPublished`)
- `POST /api/v1/admin/activities` — Body: `{ title, slug?, shortDescription?, description, coverImageUrl?, additionalImages?, location?, startDate?, endDate?, status?, isPublished?, displayOrder? }`
- `GET /api/v1/admin/activities/:id`
- `PATCH /api/v1/admin/activities/:id`
- `DELETE /api/v1/admin/activities/:id`
- `PATCH /api/v1/admin/activities/:id/status`

### Advisors Management
- `GET /api/v1/admin/advisors` (Query: `page`, `limit`, `search`, `isActive`, `isPublished`, `isFeatured`)
- `POST /api/v1/admin/advisors` — Body: `{ fullName, slug?, designation, profileImageUrl?, shortBiography, detailedBiography?, contactEmail?, contactPhone?, displayOrder?, isActive?, isFeatured?, isPublished? }`
- `GET /api/v1/admin/advisors/:id`
- `PATCH /api/v1/admin/advisors/:id`
- `DELETE /api/v1/admin/advisors/:id`
- `PATCH /api/v1/admin/advisors/:id/status`

### Volunteer Members Management
- `GET /api/v1/admin/volunteer-members`
- `POST /api/v1/admin/volunteer-members` — Body: `{ fullName, role, department?, bio, imageUrl?, tenure?, displayOrder?, isPublished? }`
- `PATCH /api/v1/admin/volunteer-members/:id`
- `DELETE /api/v1/admin/volunteer-members/:id`

### Image Uploads (Admin)
- `POST /api/v1/admin/uploads/image?folder=hero`
  - Allowed `folder`: `hero | donation-funds | beneficiary-stories | activities | advisors | volunteer-members | payment-methods | donation-proofs | general`
  - `multipart/form-data` with field `file` (JPEG/PNG/WebP/GIF, max `5MB`).

### Security Audit Logs
- `GET /api/v1/admin/audit-logs` (Query: `page`, `limit`, `search`, `action`, `status`, `resourceType`, `adminUserId`)

---

## 5. Realtime WebSocket Events (`/realtime`)

Connect with Socket.IO client to `http://localhost:3000/realtime` (with `withCredentials: true` for Admin Dashboard).

- **Public Room Events** (no auth required):
  - `public:content-updated` → `{ section, id?, slug?, timestamp }`
  - `public:content-deleted` → `{ section, id?, slug?, timestamp }`
  - `section` values: `'hero' | 'donation-funds' | 'payment-methods' | 'beneficiary-stories' | 'activities' | 'advisors'`
- **Admin Room Events** (valid `SUPER_ADMIN` JWT cookie / auth token + active DB session required):
  - `admin:donation-created` → `{ id, fundId, amount, status, createdAt }`
  - `admin:donation-status-changed` → `{ id, status, reviewedAt }`
