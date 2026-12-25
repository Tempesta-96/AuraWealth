from secrets import compare_digest, token_urlsafe


def new_csrf_token():
    return token_urlsafe(32)


def csrf_valid(expected, supplied):
    return isinstance(expected, str) and isinstance(supplied, str) and bool(expected) and compare_digest(expected.encode('utf-8'), supplied.encode('utf-8'))
