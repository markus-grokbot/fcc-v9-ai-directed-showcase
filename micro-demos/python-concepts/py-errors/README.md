# py-errors prototype (deferred concept `py-errors`)

Tiny, dependency-free demonstration of Python error handling for a
synthetic temperature-log import. Not wired into the showcase data model
and **not** marked `built`; it is a research prototype only.

Shows:

- A custom exception hierarchy (`ImportProblem` → `MalformedRow`,
  `InvalidReading`) with `raise ... from` chaining.
- EAFP parsing (`try` the split/convert, translate the concrete error).
- Fail-closed batch import: good rows kept, bad rows rejected with a reason,
  no partial or corrupt `Reading`.

Run the tests:

```sh
cd prototypes/py-errors
python3 -m unittest -v
```

Synthetic data only, no network, stdlib only.
