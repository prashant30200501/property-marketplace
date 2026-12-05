"""Enquiry status lifecycle.

The full set of statuses an enquiry can hold and the transitions a *broker*
may initiate. `new` (customer created it, nobody assigned yet) and
`assigned` (an admin attached a broker) are both "awaiting broker response"
states: in either one the broker can Accept or Reject.

Lifecycle:

    new / assigned  --Accept-->  accepted  --Start Follow-Up-->  in_progress
                    \\--Reject-->  rejected (terminal)
    accepted / in_progress      --Close-->  closed (terminal)

`closed` and `rejected` are terminal: no broker transition leaves them.
"""

# Every value a valid enquiry may hold. Anything else is invalid.
ALLOWED_STATUSES = {
    "new",
    "assigned",
    "accepted",
    "in_progress",
    "closed",
    "rejected",
}

# Statuses meaning the broker has not yet responded.
AWAITING_RESPONSE = {"new", "assigned"}

# Broker-initiated transitions: current status -> allowed target statuses.
BROKER_STATUS_TRANSITIONS = {
    "new": {"accepted", "rejected"},
    "assigned": {"accepted", "rejected"},
    "accepted": {"in_progress", "closed"},
    "in_progress": {"closed"},
    "closed": set(),
    "rejected": set(),
}

TERMINAL_STATUSES = {"closed", "rejected"}


def normalize_status(status) -> str:
    """Return the canonical lowercase status string ("" when None)."""
    return (status or "").strip().lower()


def is_valid_status(status) -> bool:
    return normalize_status(status) in ALLOWED_STATUSES


def can_broker_transition(current, target) -> bool:
    """Return True if a broker may move an enquiry from `current` to `target`.

    `current` must be an exact canonical status string (one of
    :data:`ALLOWED_STATUSES`); anything else — including case/whitespace
    variants, empty, or None — makes no transition legal. Callers are
    expected to validate the stored value against the canonical set before
    calling this function.

    `target` is case- and whitespace-insensitive (it is normalized). A
    broker may never transition into `new` or `assigned` (those are set by
    the customer-creation and admin-assignment flows respectively), so only
    the targets in :data:`BROKER_STATUS_TRANSITIONS` are reachable.
    """
    target_key = normalize_status(target)
    if target_key not in ALLOWED_STATUSES:
        return False
    allowed = BROKER_STATUS_TRANSITIONS.get(current)
    if allowed is None:
        # `current` is not one of the canonical statuses -> nothing may move.
        return False
    return target_key in allowed


def is_terminal(status) -> bool:
    return normalize_status(status) in TERMINAL_STATUSES


def is_awaiting_response(status) -> bool:
    return normalize_status(status) in AWAITING_RESPONSE
