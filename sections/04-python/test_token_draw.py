import random
import unittest

from workshop_data import HAT_CONTENTS
from token_draw import Hat, experiment


class TokenDrawTests(unittest.TestCase):
    def test_hat_holds_all_tokens(self):
        hat = Hat(**HAT_CONTENTS)
        self.assertEqual(len(hat.contents), sum(HAT_CONTENTS.values()))

    def test_draw_reduces_contents(self):
        hat = Hat(**HAT_CONTENTS)
        taken = hat.draw(3, rng=random.Random(7))
        self.assertEqual(len(taken), 3)
        self.assertEqual(len(hat.contents), sum(HAT_CONTENTS.values()) - 3)

    def test_draw_more_than_available_returns_everything(self):
        hat = Hat(**HAT_CONTENTS)
        total = sum(HAT_CONTENTS.values())
        taken = hat.draw(total + 5, rng=random.Random(7))
        self.assertEqual(len(taken), total)
        self.assertEqual(hat.contents, [])

    def test_draw_returns_real_tokens_and_leaves_the_rest(self):
        hat = Hat(**HAT_CONTENTS)
        full = sorted(hat.contents)
        taken = hat.draw(4, rng=random.Random(7))
        self.assertEqual(sorted(taken + hat.contents), full)
        self.assertEqual(sorted(set(full)), sorted(HAT_CONTENTS))

    def test_draw_without_generator_is_repeatable(self):
        self.assertEqual(Hat(**HAT_CONTENTS).draw(4), Hat(**HAT_CONTENTS).draw(4))

    def test_negative_draw_is_rejected(self):
        with self.assertRaises(ValueError):
            Hat(**HAT_CONTENTS).draw(-1)

    def test_experiment_is_deterministic_for_seed(self):
        first = experiment(Hat(**HAT_CONTENTS), {"saw": 1}, 2, 100, random.Random(7))
        second = experiment(Hat(**HAT_CONTENTS), {"saw": 1}, 2, 100, random.Random(7))
        self.assertEqual(first, second)
        self.assertGreaterEqual(first, 0.0)
        self.assertLessEqual(first, 1.0)

    def test_impossible_expectation_gives_zero(self):
        result = experiment(Hat(**HAT_CONTENTS), {"saw": 3}, 9, 20, random.Random(7))
        self.assertEqual(result, 0.0)

    def test_certain_expectation_gives_one(self):
        result = experiment(Hat(**HAT_CONTENTS), {"saw": 2}, 9, 20, random.Random(7))
        self.assertEqual(result, 1.0)

    def test_experiment_does_not_consume_the_original_hat(self):
        hat = Hat(**HAT_CONTENTS)
        before = sorted(hat.contents)
        experiment(hat, {"clamp": 2}, 4, 10, random.Random(7))
        self.assertEqual(sorted(hat.contents), before)


if __name__ == "__main__":
    unittest.main()
