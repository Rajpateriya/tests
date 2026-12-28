import hashlib
import hmac
from datetime import datetime, timezone

import pytest
from httpx import AsyncClient


def _sign(order_id: str, payment_id: str, secret: str = "mock_secret_key_12345") -> str:
    msg = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


@pytest.mark.asyncio
async def test_contest_full_flow_rank_map_and_prize_distribution(
    client: AsyncClient,
    setup_test_db,
    auth_admin_headers: dict,
    auth_student_headers: dict,
    mock_razorpay,
):
    now = datetime.now(timezone.utc)

    # Seed one course + one test so contest integrates with real course/test records
    await setup_test_db.tests.insert_one(
        {
            "_id": "test_contest_1",
            "title": "All-India Mega Contest Test",
            "test_type": "FULL",
            "duration_minutes": 60,
            "total_questions": 50,
            "question_ids": [],
            "is_active": True,
            "created_at": now,
        }
    )
    await setup_test_db.courses.insert_one(
        {
            "_id": "course_contest_1",
            "title": "SSC Mega Contest Prep Course",
            "target_exam": "SSC CGL",
            "tagline": "Complete prep linked with live contest",
            "description": "Linked course",
            "original_price": 999,
            "discounted_price": 499,
            "subjects": ["Quant", "Reasoning"],
            "quizzes": [{"id": "test_contest_1", "title": "All-India Mega Contest Test"}],
            "is_active": True,
            "is_published": True,
            "enrolled_count": 0,
            "created_at": now,
        }
    )

    # Admin creates paid contest (₹199)
    create_resp = await client.post(
        "/api/v1/contests",
        json={
            "title": "All-India Grand Scholarship Contest",
            "tagline": "Win cash prizes & PrepCoins",
            "description": "Live ranked contest with integrated course",
            "status": "LIVE",
            "course_id": "course_contest_1",
            "test_id": "test_contest_1",
            "entry_fee_rupees": 199,
        },
        headers=auth_admin_headers,
    )
    assert create_resp.status_code == 201, create_resp.text
    contest = create_resp.json()["data"]
    contest_id = contest["id"]
    assert contest["total_cash_prize_pool"] == 8500
    assert contest["consolation_prep_coins"] == 100
    assert contest["linked_course"]["id"] == "course_contest_1"

    # Student registers via Razorpay order + HMAC signature verify
    mock_razorpay.order.create.return_value = {
        "id": "order_contest_stu_1",
        "amount": 19900,
        "currency": "INR",
        "receipt": "rcpt_cnt_1",
        "status": "created",
    }
    order_resp = await client.post(
        f"/api/v1/contests/{contest_id}/create-order",
        headers=auth_student_headers,
    )
    assert order_resp.status_code == 200
    assert order_resp.json()["data"]["amount_paise"] == 19900

    # Bad signature rejected
    bad_sig = await client.post(
        f"/api/v1/contests/{contest_id}/verify-payment",
        json={
            "order_id": "order_contest_stu_1",
            "payment_id": "pay_contest_stu_1",
            "signature": "invalid",
        },
        headers=auth_student_headers,
    )
    assert bad_sig.status_code == 400

    # Valid signature succeeds -> returns redirect_path to /contest/{id} & unlocks linked course
    good_sig = _sign("order_contest_stu_1", "pay_contest_stu_1")
    verify_resp = await client.post(
        f"/api/v1/contests/{contest_id}/verify-payment",
        json={
            "order_id": "order_contest_stu_1",
            "payment_id": "pay_contest_stu_1",
            "signature": good_sig,
        },
        headers=auth_student_headers,
    )
    assert verify_resp.status_code == 200
    reg_data = verify_resp.json()["data"]
    assert reg_data["redirect_path"] == f"/contest/{contest_id}"
    assert reg_data["status"] == "REGISTERED"

    student_doc = await setup_test_db.users.find_one({"email": "student@mockexam.com"})
    enrolled_ids = [
        e["course_id"] for e in student_doc.get("profile", {}).get("enrolled_courses", [])
    ]
    assert "course_contest_1" in enrolled_ids

    # Seed 6 additional registered users + 1 UNREGISTERED user with a high score
    extra_users = [
        ("u_c1", "Aarav Rank1", 98.0, 96.0, 1800),
        ("u_c2", "Diya Rank2", 95.0, 94.0, 1900),
        ("u_c3", "Kabir Rank3", 90.0, 90.0, 2000),
        ("u_c4", "Mira Rank4", 90.0, 88.0, 2100),  # tie-break by accuracy below Kabir
        ("u_c5", "Rohan Rank5", 85.0, 85.0, 2200),
        ("u_c6", "Neha Rank6", 70.0, 75.0, 2400),
    ]
    for uid, uname, score, acc, tsec in extra_users:
        await setup_test_db.users.insert_one(
            {
                "_id": uid,
                "email": f"{uid}@example.com",
                "full_name": uname,
                "role": "user",
                "is_active": True,
                "profile": {"coins_balance": 20},
                "created_at": now,
            }
        )
        await setup_test_db.contest_registrations.insert_one(
            {
                "_id": f"reg_{uid}",
                "contest_id": contest_id,
                "user_id": uid,
                "user_name": uname,
                "user_email": f"{uid}@example.com",
                "status": "REGISTERED",
                "reward_credited": False,
                "registered_at": now,
            }
        )
        await setup_test_db.attempts.insert_one(
            {
                "_id": f"att_{uid}",
                "user_id": uid,
                "test_id": "test_contest_1",
                "status": "COMPLETED",
                "total_score": score,
                "max_possible_score": 100.0,
                "accuracy_percentage": acc,
                "total_time_taken_seconds": tsec,
                "created_at": now,
            }
        )

    # Unregistered user with 100 score MUST NOT appear in this contest's rank map
    await setup_test_db.attempts.insert_one(
        {
            "_id": "att_outsider",
            "user_id": "u_unregistered",
            "test_id": "test_contest_1",
            "status": "COMPLETED",
            "total_score": 100.0,
            "max_possible_score": 100.0,
            "accuracy_percentage": 100.0,
            "total_time_taken_seconds": 600,
            "created_at": now,
        }
    )

    # Student attempts with score 50 -> Rank 7 of 7 (eligible for 100 PrepCoins)
    student_initial_coins = student_doc.get("profile", {}).get("coins_balance", 0)
    await setup_test_db.attempts.insert_one(
        {
            "_id": "att_student",
            "user_id": student_doc["_id"],
            "test_id": "test_contest_1",
            "status": "COMPLETED",
            "total_score": 50.0,
            "max_possible_score": 100.0,
            "accuracy_percentage": 60.0,
            "total_time_taken_seconds": 2500,
            "created_at": now,
        }
    )

    # Check Live Rank Map
    rm_resp = await client.get(
        f"/api/v1/contests/{contest_id}/rank-map",
        headers=auth_student_headers,
    )
    assert rm_resp.status_code == 200
    rm = rm_resp.json()["data"]
    assert rm["total_registered"] == 7
    assert rm["total_attempted"] == 7
    assert rm["leaderboard"][0]["user_name"] == "Aarav Rank1"
    assert rm["leaderboard"][0]["reward_amount"] == 5000
    assert rm["leaderboard"][1]["reward_amount"] == 2000
    assert rm["leaderboard"][2]["reward_amount"] == 500
    assert rm["leaderboard"][3]["user_name"] == "Mira Rank4"
    assert rm["leaderboard"][3]["reward_amount"] == 500
    assert rm["leaderboard"][4]["reward_amount"] == 500
    assert rm["leaderboard"][5]["reward_type"] == "PREP_COINS"
    assert rm["leaderboard"][5]["reward_amount"] == 100
    assert rm["current_user_entry"]["rank"] == 7
    assert rm["current_user_entry"]["reward_type"] == "PREP_COINS"
    assert rm["current_user_entry"]["reward_amount"] == 100
    assert rm["score_to_next_tier"] == 35.0  # 85 - 50 to reach Rank 5
    # Outsider excluded
    assert all(e["user_id"] != "u_unregistered" for e in rm["leaderboard"])

    # Check student's Contest Dashboard endpoint
    dash_resp = await client.get(
        "/api/v1/contests/my-dashboard",
        headers=auth_student_headers,
    )
    assert dash_resp.status_code == 200
    dash_items = dash_resp.json()["data"]
    assert len(dash_items) == 1
    assert dash_items[0]["rank"] == 7
    assert dash_items[0]["projected_reward_amount"] == 100

    # Admin distributes rewards (idempotent)
    dist_resp = await client.post(
        f"/api/v1/contests/{contest_id}/distribute-rewards",
        headers=auth_admin_headers,
    )
    assert dist_resp.status_code == 200
    dist = dist_resp.json()["data"]
    assert dist["cash_winners_count"] == 5
    assert dist["prep_coins_credited_count"] == 2
    assert dist["total_prep_coins_awarded"] == 200

    # Verify PrepCoins actually added via existing wallet
    u6_after = await setup_test_db.users.find_one({"_id": "u_c6"})
    assert u6_after["profile"]["coins_balance"] == 120  # 20 + 100
    stu_after = await setup_test_db.users.find_one({"_id": student_doc["_id"]})
    assert stu_after["profile"]["coins_balance"] == student_initial_coins + 100

    # Running distribute-rewards again MUST NOT double-credit PrepCoins
    dist_again = await client.post(
        f"/api/v1/contests/{contest_id}/distribute-rewards",
        headers=auth_admin_headers,
    )
    assert dist_again.status_code == 200
    assert dist_again.json()["data"]["prep_coins_credited_count"] == 0
    u6_after_twice = await setup_test_db.users.find_one({"_id": "u_c6"})
    assert u6_after_twice["profile"]["coins_balance"] == 120
