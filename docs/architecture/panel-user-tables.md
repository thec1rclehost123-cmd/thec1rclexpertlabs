# User tables: one per panel

Each panel keeps its accounts in its own table. One email can have one account
in every panel, and never two in the same panel.

![Table structure](panel-user-tables.png)

| Table | Accounts | Own columns |
| --- | --- | --- |
| `guest_users` | Guest Portal | `phoneNumber`, `phoneNumberVerified` |
| `partner_users` | Partner Dashboard | `types`: `venue`, `host`, `promoter`; `phoneNumber`, `phoneNumberVerified` |
| `scanner_users` | Door supervisors and gate staff | none |
| `admin_users` | Admin Console | `is_owner`, `role`, `isActive`, `version` |

- `is_owner: true` makes an admin a super admin, whatever `role` says. The API
  still reports it as role `super`.
- `types` is filled when an application is approved or an invitation accepted.
  It describes the account. Access is still decided by `v2_organizations`.
- A phone number can be on one partner account. It is saved when the partner
  verifies it, and checked again when an application is opened and submitted.
  A guest can have the same number in the Guest panel.
- `v2_auth_accounts` (logins) and `v2_auth_sessions` are shared. Each row has a
  `panel`, and one panel can never read another's rows.

Code: `packages/core/src/domain/models/user-panel.ts`,
`packages/core/src/infrastructure/firestore/panel-user-tables.ts`,
`apps/api-gateway/src/lib/auth/panel-auth.ts`.

## How the server knows the panel

All panels can use one API address. Nothing needs to be set.

- **Guest** has its own routes (email code, Google, Apple), so it always opens
  the guest account.
- **Partner, Scanner and Admin** share `/auth/login`, which gets only an email
  and a password. The password is tried in this order: partner, scanner, admin,
  guest.

**The one limit:** someone with the same email **and** the same password in two
of Partner, Scanner and Admin always gets the first one. They need a different
password in each.

### Optional: one address per panel

This removes that limit. Point four hostnames at the same API server, add them
to `NGINX_ADDITIONAL_SERVER_NAMES` if the server uses nginx, and set:

```
PANEL_API_HOSTS=guest=guest-api.example.com,partner=partner-api.example.com,scanner=scanner-api.example.com,admin=admin-api.example.com
```

Then set each frontend's `NEXT_PUBLIC_API_BASE_URL` (`EXPO_PUBLIC_API_BASE_URL`
for the scanner) and redeploy it.

| Address | Accounts that can sign in |
| --- | --- |
| Guest | guest |
| Partner | partner, then scanner (invited door staff accept on the dashboard) |
| Scanner | scanner, then partner (an owner can work the door) |
| Admin | admin |

## Putting it online

Do these one after another. If the server deploys by itself when `backend`
changes, don't merge before step 2.

1. Check. This changes nothing. The settings come from `.env.development` unless
   the environment says otherwise.
   ```
   pnpm --filter api-gateway migrate:panel-users
   ```
2. Copy the accounts.
   ```
   pnpm --filter api-gateway migrate:panel-users --apply --project <project-id>
   ```
3. Deploy the API. Never before step 2: it reads the new tables, so nobody could
   sign in.
4. Run the copy once more, for anyone who signed up in between. Changes made to
   an already copied account in that time are not picked up.

The check also lists partners who share a phone number. Whoever verified it first
keeps it. The others can still sign in, but need a different number for their next
application.

The frontends don't change. People keep their id and password. Someone who used
two panels with one account has to sign in again.

**Going back:** deploy the previous API. The old tables (`v2_auth_users`,
`v2_admins`) are never changed. Accounts and passwords created after the switch
exist only in the new tables.
