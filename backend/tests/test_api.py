import os
import tempfile
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from app import security

EXPECTED_GAMES = {"skybound-islands", "knightfall", "abyss-quest",
                  "starforge-racer", "shadow-logic", "tide-town"}


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.env = patch.dict(os.environ, {
            "TOONIVERSE_SQLITE_PATH": self.folder.name + "/test.sqlite3",
            "DATABASE_URL": "",
            "TOONIVERSE_COOKIE_SECURE": "false",
        })
        self.env.start()
        self.client = TestClient(app)
        self.client.__enter__()
        self.credentials = {"username": "tester", "password": "unique-test123!"}

    def tearDown(self):
        self.client.__exit__(None, None, None)
        self.env.stop()
        self.folder.cleanup()

    def register(self):
        response = self.client.post("/api/auth/register", json=self.credentials)
        self.assertEqual(response.status_code, 201)
        return response

    def test_catalogue(self):
        self.assertEqual(self.client.get("/api/health").status_code, 200)
        games = self.client.get("/api/games").json()
        self.assertEqual({g["id"] for g in games if g["status"] == "available"}, EXPECTED_GAMES)
        self.assertTrue(all(g["levels"] == 3 and g["maxScore"] > 0 for g in games))
        self.assertTrue(all(set(g["platforms"]) == {"PC", "Mobile"} for g in games))
        self.assertEqual(self.client.get("/api/games/missing").status_code, 404)

    def test_login_and_save_progress(self):
        self.assertEqual(self.client.get("/api/library").status_code, 401)
        response = self.register()
        self.assertIn("HttpOnly", response.headers["set-cookie"])
        self.assertNotIn("password", response.json())
        self.assertEqual(self.client.put("/api/library/skybound-islands", json={"saved": True}).status_code, 200)
        self.assertEqual(self.client.put("/api/progress/skybound-islands", json={"highest_level": 2, "best_score": 1300}).status_code, 200)
        self.client.put("/api/progress/skybound-islands", json={"highest_level": 1, "best_score": 100})
        saved = self.client.get("/api/library").json()
        self.assertEqual(saved["favorites"], ["skybound-islands"])
        self.assertEqual(saved["progress"]["skybound-islands"]["best_score"], 1300)
        self.assertEqual(self.client.post("/api/auth/logout").status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)
        self.assertEqual(self.client.post("/api/auth/login", json=self.credentials).status_code, 200)
        self.assertEqual(self.client.get("/api/library").json(), saved)

    def test_each_game_progress_is_independent_and_bounded(self):
        self.register()
        games = self.client.get("/api/games").json()
        for game in games:
            route = "/api/progress/" + game["id"]
            record = {"highest_level": game["levels"], "best_score": game["maxScore"], "completed": True}
            self.assertEqual(self.client.put(route, json=record).status_code, 200, game["id"])
            self.assertEqual(self.client.put(route, json={**record, "best_score": game["maxScore"] + 1}).status_code, 422)
            self.assertEqual(self.client.put(route, json={**record, "highest_level": game["levels"] + 1}).status_code, 422)
        saved = self.client.get("/api/library").json()["progress"]
        self.assertEqual(set(saved), EXPECTED_GAMES)
        for game in games:
            self.assertEqual(saved[game["id"]]["best_score"], game["maxScore"])
            self.assertTrue(saved[game["id"]]["completed"])

    def test_other_user_isolated(self):
        self.register()
        self.client.put("/api/library/skybound-islands", json={"saved": True})
        self.client.post("/api/auth/logout")
        self.client.post("/api/auth/register", json={"username": "other", "password": "unique-password!"})
        self.assertEqual(self.client.get("/api/library").json()["favorites"], [])

    def test_reject_invalid_game_or_completion(self):
        self.register()
        self.assertEqual(self.client.put("/api/progress/nonexistent", json={"highest_level": 1, "best_score": 100}).status_code, 404)
        self.assertEqual(self.client.put("/api/progress/skybound-islands", json={"highest_level": 2, "best_score": 200, "completed": True}).status_code, 422)

    def test_cross_origin_rejected(self):
        self.assertEqual(self.client.post("/api/auth/register", json=self.credentials, headers={"Origin": "https://evil.example"}).status_code, 403)

    def test_passwords_salted(self):
        a = security.hash_password("a secure password")
        b = security.hash_password("a secure password")
        self.assertNotEqual(a, b)
        self.assertTrue(security.verify_password("a secure password", a))
        self.assertFalse(security.verify_password("wrong password", a))

    def test_validation_does_not_echo_password(self):
        secret = "private"
        response = self.client.post("/api/auth/register", json={"username": "tester", "password": secret})
        self.assertEqual(response.status_code, 422)
        self.assertNotIn(secret, response.text)
