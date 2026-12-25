import unittest
from services.session_security import new_csrf_token, csrf_valid
from config.settings import validate_settings


class SessionSecurityTests(unittest.TestCase):
    def test_tokens_are_unique_and_match(self):
        first, second = new_csrf_token(), new_csrf_token()
        self.assertNotEqual(first, second)
        self.assertTrue(csrf_valid(first, first))
        self.assertFalse(csrf_valid(first, second))

    def test_empty_and_nonstring_tokens_rejected(self):
        for expected, supplied in ((None, None), ('', ''), ('abc', 123), ('abc', None), ('abc', '中文')):
            self.assertFalse(csrf_valid(expected, supplied))

    def test_production_requires_secret(self):
        with self.assertRaises(RuntimeError): validate_settings({'DEMO_MODE': False, 'SECRET_KEY': 'short'})
        validate_settings({'DEMO_MODE': False, 'SECRET_KEY': 'x'*32})
        validate_settings({'DEMO_MODE': True})
