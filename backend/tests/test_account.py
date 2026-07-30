def test_create_user(client) -> None:
    response = client.post(
        "/api/accounts/",
        json={
            "firstname": "mohit",
            "lastname": "chaniyal",
            "password": "chaniyal@123",
            "username": "mohitchaniyal",
            "phone": "+918218504905",
            "email": "user@example.com",
        },
    )
    assert response.status_code == 200


def test_create_user_existing_username(client) -> None:
    response = client.post(
        "/api/accounts/",
        json={
            "firstname": "mohit",
            "lastname": "chaniyal",
            "password": "chaniyal@123",
            "username": "mohitchaniyal",
            "phone": "+918218504905",
            "email": "user@example.com",
        },
    )
    assert response.status_code == 200

    response = client.post(
        "/api/accounts/",
        json={
            "firstname": "mohit",
            "lastname": "chaniyal",
            "password": "chaniyal@123",
            "username": "mohitchaniyal",
            "phone": "+918218504905",
            "email": "user@example.com",
        },
    )
    assert response.status_code == 409
