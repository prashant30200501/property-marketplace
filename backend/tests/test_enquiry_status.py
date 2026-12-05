"""Unit tests for the enquiry transition rules (app.enquiry_status)."""

import sys
import os

import pytest

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app import enquiry_status


@pytest.mark.parametrize(
    "current,target",
    [
        ("new", "accepted"),
        ("new", "rejected"),
        ("assigned", "accepted"),
        ("assigned", "rejected"),
        ("accepted", "in_progress"),
        ("accepted", "closed"),
        ("in_progress", "closed"),
    ],
)
def test_valid_transitions(current, target):
    assert enquiry_status.can_broker_transition(current, target)


@pytest.mark.parametrize(
    "current,target",
    [
        # No backwards moves.
        ("accepted", "new"),
        ("accepted", "assigned"),
        ("accepted", "rejected"),
        ("in_progress", "accepted"),
        ("in_progress", "rejected"),
        # Terminal states never move.
        ("closed", "accepted"),
        ("closed", "in_progress"),
        ("closed", "new"),
        ("rejected", "accepted"),
        ("rejected", "new"),
        # Brokers can never create/assign.
        ("new", "new"),
        ("new", "assigned"),
        ("assigned", "new"),
        ("assigned", "assigned"),
        # Unknown targets are never reachable.
        ("new", "bogus"),
        ("in_progress", "Pending"),
        (None, "accepted"),
    ],
)
def test_invalid_transitions(current, target):
    assert not enquiry_status.can_broker_transition(current, target)


def test_unknown_status_target_rejected():
    for target in ("Pending", "ARCHIVED", "", None):
        assert not enquiry_status.can_broker_transition("new", target)


def test_unknown_or_legacy_current_allows_no_transition():
    # Malformed / legacy stored values must NOT be silently treated as valid
    # lifecycle states: no target is reachable from them, so the endpoint
    # rejects the update (409) instead of overwriting the row.
    for current in ("", None, "Pending", "unknown-legacy", "  NEW  "):
        for target in ("accepted", "rejected", "in_progress", "closed",
                       "new", "assigned"):
            assert not enquiry_status.can_broker_transition(current, target)


def test_valid_stored_statuses_still_work():
    # Canonical rows keep their full transition behavior.
    for current in ("new", "assigned"):
        assert enquiry_status.can_broker_transition(current, "accepted")
        assert enquiry_status.can_broker_transition(current, "rejected")
    for target in ("in_progress", "closed"):
        assert enquiry_status.can_broker_transition("accepted", target)
    assert enquiry_status.can_broker_transition("in_progress", "closed")


def test_normalization_is_case_and_whitespace_insensitive():
    assert enquiry_status.is_valid_status("  Closed ")
    assert enquiry_status.is_valid_status("ACCEPTED")
    assert not enquiry_status.is_valid_status("bogus")
    assert not enquiry_status.is_valid_status(None)


def test_terminal_and_awaiting_helpers():
    assert enquiry_status.is_terminal("closed")
    assert enquiry_status.is_terminal("REJECTED")
    assert not enquiry_status.is_terminal("in_progress")
    assert enquiry_status.is_awaiting_response("new")
    assert enquiry_status.is_awaiting_response("assigned")
    assert not enquiry_status.is_awaiting_response("accepted")


def test_allowed_statuses_is_the_full_canonical_set():
    assert enquiry_status.ALLOWED_STATUSES == {
        "new",
        "assigned",
        "accepted",
        "in_progress",
        "closed",
        "rejected",
    }
