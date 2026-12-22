# Multi-tenancy readiness

## Executive summary

ClassGrid can grow into a multi-tenant system without a rewrite. The existing `School` model is a natural tenant boundary, and many core records already carry a `schoolId`. However, the current application is **not safe to run multiple schools in one shared deployment yet**: tenant filtering is inconsistent, registration accepts caller-selected school and role values, and some database relationships do not enforce that connected records belong to the same school.

The recommended direction is a **shared application and database with `School` as the tenant**, while treating the authenticated user's school membership as the source of tenant context. Do not onboard multiple schools to a shared deployment until the isolation work and cross-tenant tests below are complete.

## What exists today

- The README describes deployments as independent per school ([`README.md`](README.md#L21)).
- Prisma has a `School` model and associates users and many school-owned records with `schoolId` ([`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma#L83), [users](apps/api/prisma/schema.prisma#L107-L121), [school-owned records](apps/api/prisma/schema.prisma#L142-L159)).
- The API uses a single PostgreSQL connection configured by `DATABASE_URL` ([Prisma schema](apps/api/prisma/schema.prisma#L4-L6), [API config](apps/api/src/config/index.ts#L9-L11)).
- Several models already have uniqueness constraints scoped by school, which is a useful foundation ([examples](apps/api/prisma/schema.prisma#L189-L205), [examples](apps/api/prisma/schema.prisma#L241-L309)).
- JWT session data can include `schoolId`, but it is optional ([`session.interface.ts`](apps/api/src/interface/session.interface.ts#L3-L9)).

This is a **partial tenant-shaped model**, not an enforced tenant boundary.

## Gaps to close

### 1. Establish trusted tenant context

The public registration route accepts both a caller-supplied `schoolId` and role ([route](apps/api/src/model/authentication/route.ts#L7-L14), [validation schema](apps/api/src/model/authentication/auth.schema.ts#L2-L8)). A user must not be able to choose which school they join or grant themselves a privileged role.

Replace this with a trusted provisioning flow, such as an administrator-created account or a school-scoped invitation. Resolve the user's school membership and role on the server, issue them in the authenticated identity, and require a valid school context for tenant-owned operations. Keep tenant selection out of untrusted request bodies, query parameters, and headers unless it is checked against the authenticated user's authorized memberships.

### 2. Scope every data access

Some data paths use the session's school, while others query only by record ID:

- Teacher creation derives the school from the session, but teacher listing and repository operations do not consistently scope by school ([controller](apps/api/src/model/teacher/teacher.controller.ts#L11-L25), [controller](apps/api/src/model/teacher/teacher.controller.ts#L52-L76), [repository](apps/api/src/model/teacher/teacher.repo.ts#L31-L61), [repository](apps/api/src/model/teacher/teacher.repo.ts#L64-L99)).
- Timetable listing is school-filtered, but several ID-based read and mutation operations pass only the timetable ID ([controller](apps/api/src/model/timetable/timetable.controller.ts#L14-L20), [controller](apps/api/src/model/timetable/timetable.controller.ts#L32-L75)).
- The authorization middleware checks roles, but does not itself establish school membership or tenant ownership ([`authorization.ts`](apps/api/src/middleware/authorization.ts#L15-L36)).

For every tenant-owned resource, scope list, count, lookup, update, delete, duplicate, publish, archive, and nested-resource operations by the authenticated school. Prefer repository/service APIs that require a tenant context, and use a scoped lookup (for example, record ID plus school ID) before mutations. Return the same not-found behavior for absent and other-school records so IDs cannot be used to enumerate tenants' data.

### 3. Enforce same-school relationships in the database

Some relations connect records by their individual IDs without enforcing that both records belong to the same school. For example, `TeachingAssignment` relates to a session, teacher, subject, and class arm but has no `schoolId` of its own ([schema](apps/api/prisma/schema.prisma#L357-L394)). Other join models include `schoolId` but still relate by individual IDs rather than school-composite keys ([examples](apps/api/prisma/schema.prisma#L208-L218), [examples](apps/api/prisma/schema.prisma#L338-L349)).

Review all tenant-owned relations and choose a consistent invariant: related records must belong to the same school. Enforce it in application validation and, where practical, with composite unique keys and foreign keys that include `schoolId`. Add `schoolId` to join/association tables where needed. Plan the migration carefully: detect and repair any existing cross-school or orphaned relations before adding constraints.

### 4. Decide account membership and uniqueness rules

`User.email` is globally unique today ([schema](apps/api/prisma/schema.prisma#L107-L110)). That is compatible with a user belonging to one school, but it does not support separate accounts with the same email per school. Decide whether users can belong to one or multiple schools before changing this constraint. If multi-school membership is needed, model membership explicitly (user-to-school with a role per membership) rather than trusting a school ID supplied by the client. Avoid changing email uniqueness until this product decision is made.

### 5. Scope non-database state

- Offline timetable drafts are stored in browser `localStorage` under a key based only on timetable ID ([`useOfflineDraft.ts`](apps/web/src/hooks/useOfflineDraft.ts#L9-L16)). Include tenant/user identity in the key and clear or partition drafts on sign-out or account changes.
- Redis is a shared singleton ([`redis.ts`](apps/api/src/config/redis.ts#L1-L3)). Before adding cached tenant data, include tenant identity in cache keys and invalidation. The same applies to future queues, scheduled jobs, exports, and generated files: carry trusted tenant context through the full job lifecycle.
- `TimetableGeneration` is associated with a session ([schema](apps/api/prisma/schema.prisma#L528-L550)); ensure authorization for reading or changing it follows the owning session's school.
- Teacher CSV import is currently parsed client-side ([`ImportTeacherModal.tsx`](apps/web/src/components/modal/ImportTeacherModal.tsx#L315-L341)). If import becomes server-side, derive tenant context from the authenticated identity and validate all referenced records against that school.

## Recommended implementation sequence

### Phase 1 — Define the boundary

1. Confirm `School` is the tenant and document whether a user may belong to one or multiple schools.
2. Inventory all tenant-owned models, routes, background work, cache keys, browser persistence, uploads, and exports.
3. Make school membership and role assignment part of trusted account provisioning; remove public caller-controlled school/role assignment.

### Phase 2 — Enforce tenant scope in the API

1. Make tenant context mandatory for authenticated tenant operations.
2. Update every repository/service method to require the tenant context and include it in reads and writes.
3. Audit ID-based and nested routes, bulk operations, imports, and count/aggregate queries, not just list endpoints.
4. Ensure authorization checks both the required role and the user's membership in the resource's school.

### Phase 3 — Strengthen data integrity

1. Add or correct school-scoped uniqueness constraints.
2. Add school-aware relation constraints for association models and other cross-record relations where supported.
3. Write and review a migration that identifies existing invalid relationships, repairs or rejects them, then adds constraints.
4. Keep global uniqueness (such as email) unless the membership design explicitly requires changing it.

### Phase 4 — Prove isolation before launch

Create integration tests with at least two schools and users. Verify that a user from one school cannot list, read by ID, count, update, delete, duplicate, publish, archive, import, or access nested data belonging to the other school. Include attempts to create cross-school relationships and confirm they fail. Add coverage for role boundaries and for unauthenticated or missing-tenant requests.

The existing unit tests cover several services, but current evidence does not show comprehensive cross-tenant isolation tests ([teacher test example](apps/api/src/model/teacher/test/unit/teacher.test.ts#L1-L56), [class service test example](apps/api/src/model/class/level/test/unit/class.service.test.ts#L64-L67)).

## Readiness decision

**Feasible without a rewrite; not ready for shared multi-tenant production today.** The current schema and module structure provide a migration path, but missing tenant predicates and untrusted account provisioning are release blockers for a shared deployment. Complete the API enforcement and cross-tenant test phases before onboarding a second school into the same environment.

## Implementation acceptance checklist

- [ ] Tenant model and user membership rules are documented and approved.
- [ ] Public registration cannot select a school or grant a role.
- [ ] Every tenant-owned endpoint derives tenant context from authenticated membership.
- [ ] All repository operations, including ID-based mutations and aggregate queries, are tenant-scoped.
- [ ] Related records cannot be linked across schools.
- [ ] Migrations preserve existing data and enforce the intended constraints.
- [ ] Browser storage, caches, and asynchronous work are tenant/user-scoped where they hold tenant data.
- [ ] Automated two-school tests cover cross-tenant reads, writes, nested access, and role boundaries.
