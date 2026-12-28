"""Password and session utilities. No raw passwords or session tokens stored."""
import hashlib
import hmac
import secrets
import threading
import time
from collections import defaultdict, deque

ITERATIONS = 600_000
SESSION_SECONDS = 7 * 24 * 60 * 60
def hash_password(password):
    salt=secrets.token_bytes(16)
    digest=hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${digest.hex()}"

def verify_password(password, stored):
    try:
        algorithm, rounds, salt, expected=stored.split("$")
        if algorithm!="pbkdf2_sha256" or int(rounds)!=ITERATIONS:
            return False
        actual=hashlib.pbkdf2_hmac("sha256",password.encode("utf-8"),bytes.fromhex(salt),int(rounds))
        return hmac.compare_digest(actual,bytes.fromhex(expected))
    except (ValueError,TypeError):
        return False

def hash_token(token):
    return hashlib.sha256(token.encode("ascii")).hexdigest()

class RateLimiter:
    """Bound auth requests; production deployment should also enforce per-IP limits at the proxy."""
    def __init__(self,limit=12,seconds=60):
        self.limit,self.seconds=limit,seconds
        self.buckets=defaultdict(deque)
        self.lock=threading.Lock()
    def allow(self,key):
        now=time.monotonic()
        with self.lock:
            if len(self.buckets)>2048:
                self.buckets={k:v for k,v in self.buckets.items() if v and now-v[-1]<self.seconds}
                if len(self.buckets)>4096:
                    return False
                self.buckets=defaultdict(deque,self.buckets)
            bucket=self.buckets[key]
            while bucket and now-bucket[0]>=self.seconds:
                bucket.popleft()
            if len(bucket)>=self.limit:
                return False
            bucket.append(now)
            return True
