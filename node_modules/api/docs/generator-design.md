# Timetable Generator Design

**Status:** Current implementation and planned improvements

This document describes the generator and its API integration as implemented.
Features listed under **Future improvements** are not implemented and must not
be assumed by callers.

## 1. Current scope

The core generator is a synchronous in-memory service. The authenticated
`POST /timetables/generate` endpoint persists a `PENDING` job and immediately
returns HTTP 202 with its generation ID. A separate API worker claims queued
jobs, loads the selected term's school configuration, invokes the generator,
and persists successful output as a new DRAFT timetable. It does not publish
the timetable. The frontend polls `GET /timetables/generations/:generationId`
and opens the draft when the job succeeds.
Generation history is available through the school-scoped, paginated
`GET /timetables/generations` endpoint; it includes the requested name, term,
status, runtime, and a linkable timetable ID for successful runs.

`generateTimetable()` returns an array of placed lessons when it finds a
solution, or `null` when the solver cannot place all lesson units. The worker
records successful and failed outcomes in `TimetableGeneration`; the status
endpoint returns the current state and, on success, the timetable ID.
Unsatisfiable schedules, generator input/capacity errors, and searches that
exceed the two-minute execution limit become failed generation jobs. The solver
checks the deadline while searching and stops at its next check; the core return
value still does not include a structured failure reason, score breakdown,
seed, or search diagnostics.

The queue is database-backed, so accepted pending jobs survive API restarts.
`npm run dev` starts the API worker alongside the web and API processes. If the
API is run on its own, start exactly one worker with
`npm run worker --workspace=apps/api` in development, or
`npm run worker:start --workspace=apps/api` after building for production. The
API does not process queued jobs itself. On worker startup, jobs left in
`RUNNING` are returned to `PENDING` so they can be retried after a worker crash.
Apply the database migration before starting the API and worker.

## 2. Input and slot preparation

`POST /timetables/generate` accepts `{ termId, name }`. It uses the authenticated
user's school and user IDs; callers cannot select a different school. The
service persists these values on the generation job and the worker loads
`IGenerateTimetableInput` from
`src/service/generator/generator.types.ts` using:

- Requested days, periods, and period schedules.
- Teaching assignments, including active status, weekly periods, double-period
  requirement, and optional daily maximum.
- Teacher availability records (`UNAVAILABLE` or `PREFERRED`).
- Default assignment daily maximum, maximum teacher consecutive periods, and
  maximum teacher periods per week.

It does not currently load rooms or locked timetable entries, or accept a
random seed, search budget, or per-run preference weights. If a school has no
saved timetable configuration, the service uses the generator defaults from
the Prisma schema (2 daily periods, 3 consecutive periods, and 25 teacher
periods per week).

`generateAvailableSlots()` applies these rules:

- Requested days must be unique.
- Exactly one active period schedule may apply to each requested day; multiple
  applicable active schedules throw an error. A day without an applicable
  active schedule produces no slots.
- Only active periods whose schedule ID matches the schedule for that day are
  considered. Duplicate sequence numbers among those active periods throw an
  error.
- Only `LESSON` periods become slots; inactive periods and `BREAK` periods are
  excluded. Slots are ordered by period sequence.

Double slots are derived from single slots. A pair must be on the same day, have
adjacent sequence numbers, and have matching end/start times. Thus a break or
time gap cannot be spanned.

## 3. Assignment validation and lesson units

Inactive assignments are ignored. The configured default daily maximum and
teacher weekly/consecutive limits must be positive integers. Active assignments
are checked for a positive integer weekly period count and a valid effective
daily maximum (the assignment override, or the configured default). A
double-period assignment must require at least two periods per week and have a
daily maximum of at least two.

Each assignment is expanded into lesson units. A double-period assignment gets
one two-period unit; any remaining weekly periods become single-period units.
Each unit's domain contains only slots matching its duration.

Before solving, the generator also checks:

- The available single slots across requested days can accommodate the total
  weekly periods for each class arm.
- The number of double-period assignments per class arm does not exceed the
  number of derived double slots.
- No single active assignment exceeds the configured teacher weekly maximum.

These are capacity prechecks, not a proof that a complete timetable exists.
For example, the double-slot count does not account for pairs that overlap each
other; the solver makes the final placement decision.

## 4. Implemented hard constraints

The solver rejects a placement when it:

- Overlaps another lesson for the same class arm or teacher. Overlap is based
  on the periods' time intervals on the same day.
- Exceeds the assignment's daily or weekly period limit.
- Causes a teacher's total placed periods across assignments to exceed the
  configured weekly maximum.
- Causes a teacher's consecutive-period streak to exceed the configured limit.
  Consecutive periods must be adjacent by sequence and contiguous by time.
- Uses a period marked `UNAVAILABLE` for that teacher and day.

Double-period units reserve both periods as one placement. The solver must place
all generated units to return a timetable; otherwise it returns `null`.

The generator does **not** currently validate room conflicts or room
requirements, preserve locked entries, or return detailed diagnostics for an
unsatisfiable assignment. The endpoint scopes term lookup and loaded school data
to the authenticated user's school.

## 5. Implemented search and preferences

The solver uses recursive backtracking with:

- **Minimum Remaining Values (MRV):** selects a lesson unit with the fewest
  remaining slots.
- **Degree tie-break:** for equal-sized domains, prefers a unit sharing a
  teacher or class arm with more remaining units.
- **Forward checking:** after a tentative placement, filters the remaining
  domains against the updated timetable and abandons the branch if any domain
  becomes empty.
- **Candidate ordering:** prefers candidates that remove fewer options from
  remaining domains; ties prefer teacher `PREFERRED` availability, spreading an
  assignment to another day, and fewer class gaps, in that order.

`PREFERRED` availability is a soft preference; `UNAVAILABLE` is a hard
constraint. Assignment spread is measured as whether the candidate adds a
distinct teaching day. Gap counting is scoped to a class arm and day and counts
free teaching slots between that class-day's first and last placed periods.

These preferences are ordering heuristics, not configurable weighted scoring.
The generator returns the first solution it finds; it does not report or
maximize a final quality score. Teacher-gap scoring and daily teacher-load
balancing are not implemented. There is no seed or explicit search-node limit.
Each generation job has a two-minute execution deadline, checked throughout
solver search; if exceeded, the worker records a failed job with a timeout
message.

## 6. Tests and fixture status

Generator unit tests cover slot and double-slot generation, lesson-unit and
domain creation, assignment and capacity validation, placement constraints,
teacher availability, MRV/degree selection, candidate ordering, forward
checking, backtracking, gap counting, and scoring helpers. The integration
suite exercises `generateTimetable()` for valid and unsatisfiable schedules,
double periods, schedule selection, capacity limits, teacher availability, and
resource conflicts between teachers and class arms.

JSON examples are present in `docs/fixtures/generator/`, but the current
TypeScript tests do not load these files. They are illustrative fixtures, not a
fixture-driven test contract. The queue service and worker orchestration are
covered by timetable-generation service tests.

## 7. Future improvements

The following are planned possibilities, not current generator behavior:

1. Expand input normalization and validation for duplicate records, resource
   references, active-state consistency, and other malformed database data.
2. Support rooms and room requirements/conflicts, plus locked timetable entries
   that are validated and treated as fixed placements.
3. Return structured failure details for invalid input, capacity failures,
   locked-entry conflicts, and unsatisfiable search, rather than relying on
   thrown messages or `null`.
4. Add search diagnostics such as explored nodes, deepest conflict, and
   termination reason.
5. Improve timetable quality with configurable preferences and weights,
   including teacher gaps and daily teacher-load balance; report the resulting
   score and breakdown.
6. Make the JSON fixtures executable inputs to integration tests and keep their
   expected outcomes aligned with implemented behavior.
7. Assess more advanced solver strategies only if measured timetable sizes or
   search performance justify them. Any replacement should retain the current
   input and hard-constraint behavior.
