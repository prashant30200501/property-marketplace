"""Endpoint tests for the enquiry lifecycle.

Covers customer creation, admin assignment, the broker status-update
endpoint (valid/invalid transitions, ownership, terminal states, audit
rows, closed_at), and cross-role authorization. Uses real JWT auth against
a scratch Postgres; see conftest.py for the fixtures.
"""

import uuid

import pytest
from sqlalchemy import text

from conftest import (
    auth_headers,
    make_enquiry,
    make_property,
    make_unverified_broker,
    make_user,
    make_verified_broker,
)

from app.models import Enquiry, EnquiryActivity


# ---------------------------------------------------------------------------
# Customer creation
# ---------------------------------------------------------------------------


def test_customer_creates_enquiry(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    customer = make_user(db, role="customer")

    resp = client.post(
        "/enquiries",
        json={
            "property_id": str(property_.id),
            "customer_message": "I want a site visit.",
        },
        headers=auth_headers(customer),
    )

    assert resp.status_code == 201, resp.text
    data = resp.json()
    assert data["status"] == "new"
    assert data["assigned_broker_id"] is None
    assert data["customer_id"] == str(customer.id)


def test_broker_cannot_create_enquiry(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)

    resp = client.post(
        "/enquiries",
        json={"property_id": str(property_.id)},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 403


def test_create_enquiry_requires_available_property(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker, status="pending_review")
    customer = make_user(db, role="customer")

    resp = client.post(
        "/enquiries",
        json={"property_id": str(property_.id)},
        headers=auth_headers(customer),
    )

    assert resp.status_code == 400


# ---------------------------------------------------------------------------
# Admin assignment
# ---------------------------------------------------------------------------


def test_admin_assigns_enquiry_sets_status_and_audit(client, db):
    admin = make_user(db, role="admin")
    broker, _ = make_verified_broker(db, name="Assignee Broker")
    property_ = make_property(db, broker)
    customer = make_user(db, role="customer")
    enquiry = make_enquiry(db, customer, property_)

    resp = client.patch(
        f"/admin/enquiries/{enquiry.id}/assign",
        params={"broker_id": str(broker.id)},
        headers=auth_headers(admin),
    )

    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["status"] == "assigned"
    assert data["assigned_broker_id"] == str(broker.id)

    activity = (
        db.query(EnquiryActivity)
        .filter(EnquiryActivity.enquiry_id == enquiry.id)
        .all()
    )
    assert len(activity) == 1
    assert activity[0].old_status == "new"
    assert activity[0].new_status == "assigned"


def test_admin_cannot_assign_non_broker(client, db):
    admin = make_user(db, role="admin")
    stranger = make_user(db, role="customer")
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_)

    resp = client.patch(
        f"/admin/enquiries/{enquiry.id}/assign",
        params={"broker_id": str(stranger.id)},
        headers=auth_headers(admin),
    )

    assert resp.status_code == 400


def test_admin_cannot_assign_unverified_broker(client, db):
    admin = make_user(db, role="admin")
    unverified, _ = make_unverified_broker(db)
    eligible, _ = make_verified_broker(db)
    property_ = make_property(db, eligible)
    enquiry = make_enquiry(db, make_user(db), property_)

    resp = client.patch(
        f"/admin/enquiries/{enquiry.id}/assign",
        params={"broker_id": str(unverified.id)},
        headers=auth_headers(admin),
    )

    assert resp.status_code == 400


def test_non_admin_cannot_assign(client, db):
    customer = make_user(db, role="customer")
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, customer, property_)

    resp = client.patch(
        f"/admin/enquiries/{enquiry.id}/assign",
        params={"broker_id": str(broker.id)},
        headers=auth_headers(customer),
    )

    assert resp.status_code == 403


# ---------------------------------------------------------------------------
# Broker status updates: valid transitions
# ---------------------------------------------------------------------------


def test_broker_accepts_assigned_enquiry(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="assigned")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "accepted"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 200, resp.text
    assert resp.json()["status"] == "accepted"


def test_broker_rejects_new_enquiry(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="new")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "rejected"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 200, resp.text
    assert resp.json()["status"] == "rejected"


def test_broker_starts_follow_up(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="accepted")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "in_progress", "note": "First call done"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 200, resp.text
    assert resp.json()["status"] == "in_progress"

    activity = (
        db.query(EnquiryActivity)
        .filter(EnquiryActivity.enquiry_id == enquiry.id)
        .first()
    )
    assert activity.old_status == "accepted"
    assert activity.new_status == "in_progress"
    assert (
        activity.description
        == "Status changed from accepted to in_progress. Note: First call done"
    )
    assert activity.performed_by == broker.id


def test_broker_closes_in_progress_enquiry_sets_closed_at(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="in_progress")
    assert enquiry.closed_at is None

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "closed"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 200, resp.text
    assert resp.json()["status"] == "closed"
    assert resp.json()["closed_at"] is not None


def test_full_lifecycle_new_to_closed(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="new")

    for next_status in ("accepted", "in_progress", "closed"):
        resp = client.patch(
            f"/broker/enquiries/{enquiry.id}",
            json={"status": next_status},
            headers=auth_headers(broker),
        )
        assert resp.status_code == 200, resp.text
        assert resp.json()["status"] == next_status


# ---------------------------------------------------------------------------
# Invalid transitions
# ---------------------------------------------------------------------------


def test_terminal_states_block_reopening(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)

    for terminal in ("closed", "rejected"):
        enquiry = make_enquiry(
            db, make_user(db), property_, broker=broker, status=terminal
        )
        for reopen_target in ("accepted", "in_progress", "new", "assigned"):
            resp = client.patch(
                f"/broker/enquiries/{enquiry.id}",
                json={"status": reopen_target},
                headers=auth_headers(broker),
            )
            assert resp.status_code == 409, (terminal, reopen_target,
                                             resp.text)


def test_accepted_cannot_jump_to_rejected(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="accepted")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "rejected"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 409


def test_in_progress_cannot_regress_to_accepted(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="in_progress")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "accepted"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 409


def test_unknown_status_rejected_with_400(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_, broker=broker,
                           status="new")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "Pending"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 400


@pytest.mark.parametrize("malformed", ["bogus", "", "PENDING", "NEW"])
def test_malformed_stored_status_rejected_with_409(client, db, malformed):
    """Invalid DB values are not silently recovered: the update is 409'd.

    `NEW` (uppercase) is a legitimate value only in canonical lowercase
    form; `String(30)` columns store whatever was written, so case-variant
    garbage counts as malformed too.
    """
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(
        db, make_user(db), property_, broker=broker, status=malformed
    )

    for target in ("accepted", "rejected", "in_progress", "closed"):
        resp = client.patch(
            f"/broker/enquiries/{enquiry.id}",
            json={"status": target},
            headers=auth_headers(broker),
        )
        assert resp.status_code == 409, (malformed, target, resp.text)

    # The row is untouched: status is still the malformed value.
    db.expire_all()
    assert db.get(Enquiry, enquiry.id).status == malformed


def test_valid_new_and_assigned_statuses_still_move(client, db):
    """Regression guard: legitimate awaiting-response rows keep working."""
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)

    for stored in ("new", "assigned"):
        enquiry = make_enquiry(
            db, make_user(db), property_, broker=broker, status=stored
        )
        resp = client.patch(
            f"/broker/enquiries/{enquiry.id}",
            json={"status": "accepted"},
            headers=auth_headers(broker),
        )
        assert resp.status_code == 200, (stored, resp.text)
        assert resp.json()["status"] == "accepted"


# ---------------------------------------------------------------------------
# Ownership and authorization
# ---------------------------------------------------------------------------


def test_broker_cannot_touch_another_brokers_enquiry(client, db):
    owner, _ = make_verified_broker(db)
    other, _ = make_verified_broker(db)
    property_ = make_property(db, owner)
    enquiry = make_enquiry(db, make_user(db), property_, broker=owner,
                           status="assigned")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "accepted"},
        headers=auth_headers(other),
    )

    assert resp.status_code == 403


def test_unassigned_enquiry_unreachable_by_broker(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(db, make_user(db), property_)  # status=new, unassigned

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "accepted"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 403


def test_broker_get_enquiry_requires_ownership(client, db):
    owner, _ = make_verified_broker(db)
    other, _ = make_verified_broker(db)
    property_ = make_property(db, owner)
    enquiry = make_enquiry(db, make_user(db), property_, broker=owner,
                           status="assigned")

    assert (
        client.get(
            f"/broker/enquiries/{enquiry.id}",
            headers=auth_headers(other),
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/broker/enquiries/{enquiry.id}",
            headers=auth_headers(owner),
        ).status_code
        == 200
    )


def test_broker_list_only_returns_own_enquiries(client, db):
    owner, _ = make_verified_broker(db)
    other, _ = make_verified_broker(db)
    owner_property = make_property(db, owner)
    other_property = make_property(db, other)
    e1 = make_enquiry(db, make_user(db), owner_property, broker=owner,
                      status="assigned")
    e2 = make_enquiry(db, make_user(db), other_property, broker=other,
                      status="assigned")

    resp = client.get("/broker/enquiries", headers=auth_headers(owner))
    assert resp.status_code == 200
    ids = {e["id"] for e in resp.json()}
    assert ids == {str(e1.id)}


def test_unverified_broker_cannot_update_status(client, db):
    unverified, _ = make_unverified_broker(db)
    eligible, _ = make_verified_broker(db)
    property_ = make_property(db, eligible)
    enquiry = make_enquiry(db, make_user(db), property_, broker=unverified,
                           status="assigned")

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "accepted"},
        headers=auth_headers(unverified),
    )

    assert resp.status_code == 403


def test_missing_enquiry_is_404(client, db):
    import uuid as _uuid

    broker, _ = make_verified_broker(db)
    missing = _uuid.uuid4()
    resp = client.patch(
        f"/broker/enquiries/{missing}",
        json={"status": "accepted"},
        headers=auth_headers(broker),
    )

    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Concurrency: two simultaneous updates to the same row
# ---------------------------------------------------------------------------


def test_concurrent_duplicate_updates_only_one_wins(client, db):
    """Two simultaneous identical PATCHes: `accepted -> in_progress` twice.

    The row lock (SELECT ... FOR UPDATE) serializes them, so exactly one
    request reads `accepted` and commits `in_progress`; the other must
    re-read the committed `in_progress` and fail 409 (a status is never
    its own legal target). No matter how the two interleave, the outcome
    is deterministic: one 200, one 409, final state `in_progress`, and
    exactly one audit row for the move.
    """
    import concurrent.futures

    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(
        db, make_user(db), property_, broker=broker, status="accepted"
    )
    headers = auth_headers(broker)

    def do_patch(_):
        return client.patch(
            f"/broker/enquiries/{enquiry.id}",
            json={"status": "in_progress"},
            headers=headers,
        )

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(do_patch, range(2)))

    codes = sorted(r.status_code for r in results)
    assert codes == [200, 409], results

    db.expire_all()
    assert db.get(Enquiry, enquiry.id).status == "in_progress"

    moves = (
        db.query(EnquiryActivity)
        .filter(
            EnquiryActivity.enquiry_id == enquiry.id,
            EnquiryActivity.new_status == "in_progress",
        )
        .all()
    )
    assert len(moves) == 1
    assert moves[0].old_status == "accepted"


def test_stale_update_after_committed_move_is_409(client, db):
    """A second update issued against a status the row no longer has.

    Simulates a client that read `in_progress` (e.g. cached detail page),
    another actor closed the enquiry in the meantime, and the stale client
    now sends `in_progress` -> `closed`. The row lock forces re-reading the
    committed `closed` status, so the update is rejected instead of
    clobbering it.
    """
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(
        db, make_user(db), property_, broker=broker, status="in_progress"
    )
    headers = auth_headers(broker)

    # First close wins.
    first = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "closed"},
        headers=headers,
    )
    assert first.status_code == 200, first.text

    # Stale second close on the now-terminal row -> 409.
    second = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "closed"},
        headers=headers,
    )
    assert second.status_code == 409


# ---------------------------------------------------------------------------
# Audit descriptions
# ---------------------------------------------------------------------------


def test_audit_description_default_when_no_note(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(
        db, make_user(db), property_, broker=broker, status="new"
    )

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "accepted"},
        headers=auth_headers(broker),
    )
    assert resp.status_code == 200, resp.text

    activity = (
        db.query(EnquiryActivity)
        .filter(EnquiryActivity.enquiry_id == enquiry.id)
        .first()
    )
    assert activity.old_status == "new"
    assert activity.new_status == "accepted"
    assert activity.performed_by == broker.id
    assert activity.description == "Status changed from new to accepted."


@pytest.mark.parametrize(
    "note,expected_fragment",
    [
        ("Called the customer.", "Note: Called the customer."),
        ("  Double spaced  ", "Note: Double spaced"),
        ("", "Status changed from new to accepted."),  # empty -> default
    ],
)
def test_audit_description_preserves_user_note(client, db, note, expected_fragment):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(
        db, make_user(db), property_, broker=broker, status="new"
    )

    resp = client.patch(
        f"/broker/enquiries/{enquiry.id}",
        json={"status": "accepted", "note": note},
        headers=auth_headers(broker),
    )
    assert resp.status_code == 200, resp.text

    activity = (
        db.query(EnquiryActivity)
        .filter(EnquiryActivity.enquiry_id == enquiry.id)
        .first()
    )
    assert activity.new_status == "accepted"
    assert expected_fragment in (activity.description or "")


def test_full_lifecycle_writes_one_audit_row_per_move(client, db):
    broker, _ = make_verified_broker(db)
    property_ = make_property(db, broker)
    enquiry = make_enquiry(
        db, make_user(db), property_, broker=broker, status="new"
    )

    for next_status in ("accepted", "in_progress", "closed"):
        resp = client.patch(
            f"/broker/enquiries/{enquiry.id}",
            json={"status": next_status},
            headers=auth_headers(broker),
        )
        assert resp.status_code == 200, resp.text

    rows = (
        db.query(EnquiryActivity)
        .filter(EnquiryActivity.enquiry_id == enquiry.id)
        .order_by(EnquiryActivity.created_at)
        .all()
    )
    assert [r.new_status for r in rows] == ["accepted", "in_progress", "closed"]
    assert [r.old_status for r in rows] == ["new", "accepted", "in_progress"]
    # Every row carries a non-empty, useful description.
    for row in rows:
        assert row.description and "Status changed from" in row.description


def test_admin_assignment_audit_records_true_previous_status(client, db):
    """Assigning a `new` enquiry must record old=`new` -> new=`assigned`."""
    admin = make_user(db, role="admin")
    broker, _ = make_verified_broker(db, name="Audit Broker")
    property_ = make_property(db, broker)
    customer = make_user(db, role="customer")
    enquiry = make_enquiry(db, customer, property_)  # status = "new"

    resp = client.patch(
        f"/admin/enquiries/{enquiry.id}/assign",
        params={"broker_id": str(broker.id)},
        headers=auth_headers(admin),
    )
    assert resp.status_code == 200, resp.text

    row = (
        db.query(EnquiryActivity)
        .filter(EnquiryActivity.enquiry_id == enquiry.id)
        .first()
    )
    assert row.old_status == "new"
    assert row.new_status == "assigned"
    assert row.description == "Assigned to Audit Broker"
    assert row.performed_by == admin.id
