"""Showcase piece for the freeCodeCamp project "Build a Hash Table" (workshop version).
Buckets live in a dictionary keyed by a hand-rolled hash.
The hash is the sum of Unicode code points in the key.
Distinct keys that share a hash stay side by side, and a missing key is a no-op.
"""

from __future__ import annotations


class HashTable:
    def __init__(self) -> None:
        self.collection: dict[int, dict[str, object]] = {}

    def hash_key(self, key: str) -> int:
        return sum(ord(char) for char in key)

    def add(self, key: str, value: object) -> None:
        bucket = self.collection.setdefault(self.hash_key(key), {})
        bucket[key] = value

    def remove(self, key: str) -> None:
        digest = self.hash_key(key)
        bucket = self.collection.get(digest)
        if not bucket or key not in bucket:
            return
        del bucket[key]
        if not bucket:
            del self.collection[digest]

    def lookup(self, key: str) -> object | None:
        bucket = self.collection.get(self.hash_key(key))
        if not bucket or key not in bucket:
            return None
        return bucket[key]
