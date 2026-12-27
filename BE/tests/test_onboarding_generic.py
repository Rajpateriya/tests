import hashlib
import hmac

import pytest
from httpx import AsyncClient


def _sign(order_id: str, payment_id: str, secret: str = "mock_secret_key_12345") -> str:
    msg = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


@pytest.mark.asyncio
async def test_list_onboarding_categories(client: AsyncClient):
    resp = await client.get("/api/v1/onboarding/categories")
    assert resp.status_code == 200
    cats = resp.json()["data"]["categories"]
    slugs = [c["slug"] for c in cats]
    assert {"doctor", "makeup-artist", "salon", "gym", "photography", "coaching"}.issubset(set(slugs))
    for cat in cats:
        assert cat["fee_rupees"] == 500
        assert cat["fee_paise"] == 50000
        assert len(cat["fields"]) >= 4


@pytest.mark.asyncio
async def test_makeup_artist_and_salon_and_gym_full_flow(
    client: AsyncClient,
    auth_admin_headers: dict,
    mock_razorpay,
):
    scenarios = [
        (
            "makeup-artist",
            "MUA-",
            "order_mua_500",
            "pay_mua_500",
            {
                "name": "Priya Verma",
                "email": "priya@glamstudio.in",
                "phone": "+91 98765 43210",
                "business_name": "Priya Glam Studio",
                "specialty": "Bridal Makeup",
                "city": "Mumbai",
                "whatsapp_business_number": "9876543210",
                "instagram_handle": "@priyaglam",
                "website": "priyaglam.in",
            },
        ),
        (
            "salon",
            "SLN-",
            "order_sln_500",
            "pay_sln_500",
            {
                "name": "Riya Kapoor",
                "email": "riya@velvetsalon.in",
                "phone": "9811122233",
                "business_name": "Velvet Crown Salon",
                "salon_type": "Unisex Salon",
                "city": "Bengaluru",
                "chairs_count": 10,
            },
        ),
        (
            "gym",
            "GYM-",
            "order_gym_500",
            "pay_gym_500",
            {
                "name": "Arjun Malhotra",
                "email": "arjun@ironpulse.in",
                "phone": "9822233344",
                "business_name": "IronPulse Fitness",
                "fitness_type": "CrossFit / Functional",
                "city": "Delhi",
                "branches_count": 2,
                "website": "",
            },
        ),
    ]

    for slug, prefix, order_id, payment_id, payload in scenarios:
        mock_razorpay.order.create.return_value = {
            "id": order_id,
            "amount": 50000,
            "currency": "INR",
            "receipt": f"rcpt_{slug}",
            "status": "created",
        }

        create_resp = await client.post(
            f"/api/v1/onboarding/categories/{slug}/submissions",
            json={"data": payload},
        )
        assert create_resp.status_code == 201, create_resp.text
        sub = create_resp.json()["data"]
        assert sub["onboarding_number"].startswith(prefix)
        assert sub["category_slug"] == slug
        assert sub["payment_status"] == "PENDING"
        assert sub["amount_paise"] == 50000

        if slug == "makeup-artist":
            assert sub["data"]["website"] == "https://priyaglam.in"
        if slug == "salon":
            assert sub["data"]["chairs_count"] == 10
        if slug == "gym":
            assert sub["data"]["branches_count"] == 2
            assert sub["data"]["website"] is None

        sub_id = sub["id"]

        order_resp = await client.post(f"/api/v1/onboarding/submissions/{sub_id}/create-order")
        assert order_resp.status_code == 200
        assert order_resp.json()["data"]["amount_paise"] == 50000

        verify_resp = await client.post(
            f"/api/v1/onboarding/submissions/{sub_id}/verify-payment",
            json={
                "order_id": order_id,
                "payment_id": payment_id,
                "signature": _sign(order_id, payment_id),
            },
        )
        assert verify_resp.status_code == 200
        vdata = verify_resp.json()["data"]
        assert vdata["payment_status"] == "PAYMENT_DONE"
        assert vdata["submission"]["payment_completed"] is True
        assert "razorpay_signature" not in vdata["submission"]

        # Paid submission cannot be modified
        blocked = await client.put(
            f"/api/v1/onboarding/submissions/{sub_id}",
            json={"data": payload},
        )
        assert blocked.status_code == 409

    # Admin listing & stats
    admin_resp = await client.get("/api/v1/onboarding/submissions", headers=auth_admin_headers)
    assert admin_resp.status_code == 200
    adata = admin_resp.json()["data"]
    assert adata["total"] == 3
    assert adata["stats"]["payment_done"] == 3
    assert adata["stats"]["by_category"]["makeup-artist"] == 1
    assert adata["stats"]["by_category"]["salon"] == 1
    assert adata["stats"]["by_category"]["gym"] == 1


@pytest.mark.asyncio
async def test_dynamic_validation_and_unknown_category(client: AsyncClient):
    missing_cat = await client.get("/api/v1/onboarding/categories/astronaut")
    assert missing_cat.status_code == 404

    # Invalid select option rejected
    bad_select = await client.post(
        "/api/v1/onboarding/categories/salon/submissions",
        json={
            "data": {
                "name": "Owner Name",
                "email": "owner@salon.in",
                "phone": "9876543210",
                "business_name": "Glow Salon",
                "salon_type": "Invalid Option",
                "city": "Pune",
            }
        },
    )
    assert bad_select.status_code == 400
    assert "salon_type" in bad_select.json()["error"]["details"]["fields"]

    # Missing required category-specific field rejected
    bad_missing = await client.post(
        "/api/v1/onboarding/categories/gym/submissions",
        json={
            "data": {
                "name": "Coach Name",
                "email": "coach@gym.in",
                "phone": "9876543210",
                "business_name": "Fit Zone",
            }
        },
    )
    assert bad_missing.status_code == 400
    fields = bad_missing.json()["error"]["details"]["fields"]
    assert "fitness_type" in fields
    assert "city" in fields


@pytest.mark.asyncio
async def test_doctor_payment_security_and_idempotency(
    client: AsyncClient,
    mock_razorpay,
):
    mock_razorpay.order.create.return_value = {
        "id": "order_doc_sec_500",
        "amount": 50000,
        "currency": "INR",
        "receipt": "rcpt_doc_sec",
        "status": "created",
    }

    # Unauthenticated admin listing is rejected
    unauth = await client.get("/api/v1/onboarding/submissions")
    assert unauth.status_code == 401

    # Blank optional fields normalize to None; invalid phone/url fail with 400
    bad_phone = await client.post(
        "/api/v1/onboarding/categories/doctor/submissions",
        json={
            "data": {
                "name": "Dr. Test",
                "email": "dr@clinic.in",
                "phone": "123",
                "business_name": "Clinic",
            }
        },
    )
    assert bad_phone.status_code == 400

    bad_url = await client.post(
        "/api/v1/onboarding/categories/doctor/submissions",
        json={
            "data": {
                "name": "Dr. Test",
                "email": "dr@clinic.in",
                "phone": "9876543210",
                "business_name": "Clinic",
                "website": "not-a-valid-url",
            }
        },
    )
    assert bad_url.status_code == 400

    create_resp = await client.post(
        "/api/v1/onboarding/categories/doctor/submissions",
        json={
            "data": {
                "name": "Dr. Ananya Mehta",
                "email": "ananya@sunriseclinic.in",
                "phone": "+91 98765 43210",
                "business_name": "Sunrise Care Clinic",
                "whatsapp_business_number": "",
                "website": "   ",
            }
        },
    )
    assert create_resp.status_code == 201
    sub = create_resp.json()["data"]
    assert sub["onboarding_number"].startswith("DOC-")
    assert sub["data"]["whatsapp_business_number"] is None
    assert sub["data"]["website"] is None
    sub_id = sub["id"]

    # Create order enforces strictly 50000 paise
    order_resp = await client.post(f"/api/v1/onboarding/submissions/{sub_id}/create-order")
    assert order_resp.status_code == 200
    assert mock_razorpay.order.create.call_args.kwargs["data"]["amount"] == 50000

    # Bad signature rejected & marks FAILED
    bad_sig = await client.post(
        f"/api/v1/onboarding/submissions/{sub_id}/verify-payment",
        json={
            "order_id": "order_doc_sec_500",
            "payment_id": "pay_doc_sec_500",
            "signature": "bad_sig",
        },
    )
    assert bad_sig.status_code == 400
    after_fail = await client.get(f"/api/v1/onboarding/submissions/{sub_id}")
    assert after_fail.json()["data"]["payment_status"] == "FAILED"

    # Mismatched order ID rejected
    mismatch = await client.post(
        f"/api/v1/onboarding/submissions/{sub_id}/verify-payment",
        json={
            "order_id": "order_other_cheaper",
            "payment_id": "pay_doc_sec_500",
            "signature": _sign("order_other_cheaper", "pay_doc_sec_500"),
        },
    )
    assert mismatch.status_code == 400

    # Valid signature marks PAYMENT_DONE
    valid_sig = _sign("order_doc_sec_500", "pay_doc_sec_500")
    ok = await client.post(
        f"/api/v1/onboarding/submissions/{sub_id}/verify-payment",
        json={
            "order_id": "order_doc_sec_500",
            "payment_id": "pay_doc_sec_500",
            "signature": valid_sig,
        },
    )
    assert ok.status_code == 200
    assert ok.json()["data"]["payment_status"] == "PAYMENT_DONE"

    # Idempotent retry succeeds; re-creating order is blocked (409)
    idem = await client.post(
        f"/api/v1/onboarding/submissions/{sub_id}/verify-payment",
        json={
            "order_id": "order_doc_sec_500",
            "payment_id": "pay_doc_sec_500",
            "signature": valid_sig,
        },
    )
    assert idem.status_code == 200
    blocked_order = await client.post(f"/api/v1/onboarding/submissions/{sub_id}/create-order")
    assert blocked_order.status_code == 409
