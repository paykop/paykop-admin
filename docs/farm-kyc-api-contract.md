# Farm User KYC Activation — Backend API Contract

This document defines the backend API contract changes required to support document-based KYC review for Farm vertical sellers in `paykop-admin`.

## 1. `GET /api/v1/farm/admin/sellers`

### Query Parameters
- `status` (optional): `pending | active | rejected`
- `kyc_status` (optional, **new**): `pending | verified | rejected | unverified`
- `search` (optional): matches name, phone, or `user_id`

### Response Item (`sellers[]`)
Add `kyc_submission_id` (nullable integer) to each seller item so the admin UI can fetch the submission directly without an extra list query:

```json
{
  "user_id": "user_...",
  "role": "seller",
  "status": "pending",
  "vertical": "farm",
  "kyc_status": "pending",
  "kyc_submission_id": 42,
  "first_name": "Ramesh",
  "last_name": "Kumar",
  "phone": "+919876543210",
  "email": null,
  "approved_by": null,
  "approved_at": null,
  "created_at": "2026-12-15T09:00:00Z",
  "updated_at": "2026-12-15T09:05:00Z"
}
```

## 2. `GET /api/v1/admin/kyc/submissions`

### Query Parameters
- `page`, `limit`, `status` (existing)
- `vertical` (optional, **new**): `commerce | farm` (when omitted or `all`, return all verticals)
- `seller_user_id` (optional, **new**): filter submissions by `seller_user_id` (used as a fallback when `kyc_submission_id` is absent)

### Response Item (`submissions[]` and `GET /api/v1/admin/kyc/submissions/:id`)
Include optional Farm-friendly fields alongside existing `gstin`, `pan`, `documents[]`:

```json
{
  "id": 42,
  "seller_user_id": "user_...",
  "status": "pending",
  "vertical": "farm",
  "category_kind": "farm",
  "primary_category_id": null,
  "gstin": null,
  "pan": "ABCDE1234F",
  "aadhaar_last4": "4321",
  "farm_details": {
    "farm_name": "Green Valley Farm",
    "village": "Kolar",
    "district": "Kolar",
    "state": "Karnataka",
    "land_area_acres": 4.5
  },
  "documents": [
    {
      "doc_type": "aadhaar",
      "file_url": "https://...",
      "file_key": "kyc/...",
      "content_type": "image/jpeg",
      "uploaded_at": "2026-12-15T09:01:00Z"
    },
    {
      "doc_type": "land_record",
      "file_url": "https://...",
      "file_key": "kyc/...",
      "content_type": "application/pdf",
      "uploaded_at": "2026-12-15T09:02:00Z"
    }
  ],
  "rejection_reason": null,
  "submitted_at": "2026-12-15T09:05:00Z",
  "reviewed_at": null,
  "reviewed_by": null
}
```

## 3. Approve / Reject Endpoints (Existing)
- `POST /api/v1/admin/kyc/submissions/:id/approve`
  - Sets submission `status = "verified"` and updates the user's `kyc_status = "verified"` (including farm vertical seller records).
  - Does **not** automatically change the farm seller role `status` (`pending` vs `active`), keeping role approval and KYC verification independent.
- `POST /api/v1/admin/kyc/submissions/:id/reject`
  - Body: `{ "reason": "..." }`
  - Sets submission `status = "rejected"`, `rejection_reason`, and updates the user's `kyc_status = "rejected"`.
