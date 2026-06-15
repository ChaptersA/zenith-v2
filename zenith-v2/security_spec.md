# Security Specification for Zenith Project Manager

## Data Invariants
1. A project must always have an owner.
2. Only the owner or invited members (if we implement members later, for now just owner) can read/write project data.
3. Tasks, Risks, Stakeholders, and Resources must belong to a valid project.
4. Timestamps must be server-generated.

## The Dirty Dozen Payloads (Rejection Targets)
1. **Identity Spoofing**: Creating a project with someone else's UID as `ownerId`.
2. **Resource Poisoning**: Task IDs that are 2KB long strings.
3. **Ghost Fields**: Adding `isVerified: true` to a project document.
4. **Orphaned Writes**: Creating a task for a project ID that does not exist.
5. **Privilege Escalation**: Modifying someone else's project metadata.
6. **Timeline Tampering**: Manually setting `createdAt` to a past date.
7. **Negative Budget**: Setting a project budget to -500.
8. **Invalid Status**: Setting a task status to "invalid_status".
9. **Large String Attack**: Setting a task description to a 2MB string.
10. **ID Injection**: Using `../../others/doc` as a project ID (guarded by path rules).
11. **PII Leak**: Unauthorized read of user profile private data (if implemented).
12. **Update Gap**: Updating `ownerId` of an existing project.

## Test Runner Plan
We will use rules-unit-testing to verify these (simulated for now, but following the pattern).
