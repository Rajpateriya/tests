import pytest
from httpx import AsyncClient

from app.services.career_service import ensure_initial_career_opening


@pytest.mark.asyncio
async def test_initial_sales_intern_job_and_filters(
    client: AsyncClient,
    setup_test_db,
):
    # Ensure launch opening activates idempotently
    await ensure_initial_career_opening(setup_test_db)
    await ensure_initial_career_opening(setup_test_db)

    jobs_resp = await client.get("/api/v1/careers/jobs")
    assert jobs_resp.status_code == 200
    jobs = jobs_resp.json()["data"]
    assert len(jobs) == 1
    job = jobs[0]
    assert "Sales & Business Development Intern" in job["title"]
    assert job["department"] == "Sales & Marketing"
    assert job["employment_type"] == "INTERNSHIP"
    assert "Performance-Based" in job["compensation"]
    assert "5,000" not in job["compensation"]
    assert len(job["target_industries"]) == 6
    assert len(job["responsibilities"]) == 7
    assert len(job["eligibility"]) == 5

    # Meta reflects dynamic active department
    meta_resp = await client.get("/api/v1/careers/meta")
    assert meta_resp.status_code == 200
    meta = meta_resp.json()["data"]
    assert "Sales & Marketing" in meta["departments"]
    assert meta["total_active_jobs"] == 1

    # Filter mismatch returns empty list cleanly
    empty_resp = await client.get("/api/v1/careers/jobs?employment_type=FULL_TIME")
    assert empty_resp.status_code == 200
    assert empty_resp.json()["data"] == []


@pytest.mark.asyncio
async def test_apply_duplicate_guard_and_admin_workflow(
    client: AsyncClient,
    setup_test_db,
    auth_admin_headers: dict,
):
    await ensure_initial_career_opening(setup_test_db)
    job = (await client.get("/api/v1/careers/jobs")).json()["data"][0]
    job_id = job["id"]

    # Public application succeeds
    app_resp = await client.post(
        f"/api/v1/careers/jobs/{job_id}/apply",
        json={
            "full_name": "Karan Singh",
            "email": "karan@example.com",
            "phone": "+91 98765 43210",
            "city": "Jaipur",
            "current_status": "Final Year Student",
            "linkedin_url": "linkedin.com/in/karansingh",
            "motivation": "I enjoy connecting with local businesses and closing sales targets.",
        },
    )
    assert app_resp.status_code == 201, app_resp.text
    created_app = app_resp.json()["data"]
    assert created_app["application_number"].startswith("APP-")
    assert created_app["linkedin_url"] == "https://linkedin.com/in/karansingh"
    assert created_app["status"] == "NEW"

    # Duplicate application for same role + email rejected (409)
    dup_resp = await client.post(
        f"/api/v1/careers/jobs/{job_id}/apply",
        json={
            "full_name": "Karan Singh",
            "email": "karan@example.com",
            "phone": "9876543210",
            "city": "Jaipur",
            "current_status": "Student",
            "motivation": "Applying again by mistake for the same role.",
        },
    )
    assert dup_resp.status_code == 409

    # Unauthenticated admin endpoint rejected (401)
    unauth = await client.get("/api/v1/careers/admin/applications")
    assert unauth.status_code == 401

    # Admin lists applications & updates status to SHORTLISTED
    list_resp = await client.get(
        "/api/v1/careers/admin/applications",
        headers=auth_admin_headers,
    )
    assert list_resp.status_code == 200
    ldata = list_resp.json()["data"]
    assert ldata["total"] == 1
    assert ldata["stats"]["new"] == 1

    upd_resp = await client.put(
        f"/api/v1/careers/admin/applications/{created_app['id']}/status",
        json={"status": "SHORTLISTED", "admin_note": "Strong communication profile"},
        headers=auth_admin_headers,
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["data"]["status"] == "SHORTLISTED"

    # Admin creates and closes a new role
    new_job = await client.post(
        "/api/v1/careers/admin/jobs",
        json={
            "title": "Growth Associate",
            "department": "Operations",
            "employment_type": "FULL_TIME",
            "work_mode": "ON_SITE",
            "location": "Delhi NCR",
            "openings": 2,
            "compensation": "₹25,000 / month",
            "short_description": "Drive regional partner operations and growth.",
            "about_role": "Full-time growth role supporting partner clinics and gyms.",
        },
        headers=auth_admin_headers,
    )
    assert new_job.status_code == 201
    new_id = new_job.json()["data"]["id"]

    await client.put(
        f"/api/v1/careers/admin/jobs/{new_id}",
        json={"status": "CLOSED"},
        headers=auth_admin_headers,
    )
    closed_apply = await client.post(
        f"/api/v1/careers/jobs/{new_id}/apply",
        json={
            "full_name": "Late Applicant",
            "email": "late@example.com",
            "phone": "9123456789",
            "city": "Delhi",
            "current_status": "Graduate",
            "motivation": "Interested in joining the growth team.",
        },
    )
    assert closed_apply.status_code == 400
