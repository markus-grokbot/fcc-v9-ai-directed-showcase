# py-oop prototype (deferred concept `py-oop`)

Tiny, dependency-free demonstration of Python OOP for a synthetic media
catalogue. Not wired into the showcase data model and **not** marked
`built`; it is a research prototype only.

Shows:

- An abstract base (`Media(ABC)`) with an abstract `describe()`.
- Two subclasses (`Film`, `Series`) implementing polymorphism.
- Encapsulation via read-only properties and validation in `__init__`.
- A `__str__` that delegates to `describe()`.

Run the tests:

```sh
cd prototypes/py-oop
python3 -m unittest -v
```

Synthetic data only, no network, stdlib only.
