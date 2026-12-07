export function isPrime(n) {
  if (!Number.isInteger(n)) throw new TypeError('n must be an integer');
  if (n < 0) throw new RangeError('n must be non-negative');
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let divisor = 3; divisor <= Math.sqrt(n); divisor += 2) {
    if (n % divisor === 0) return false;
  }
  return true;
}

export function nextPrime(n) {
  if (!Number.isInteger(n)) throw new TypeError('n must be an integer');
  if (n < 0) throw new RangeError('n must be non-negative');
  let candidate = n + 1;
  while (!isPrime(candidate)) candidate += 1;
  return candidate;
}

export function primeTeeth(min) {
  if (!Number.isInteger(min)) throw new TypeError('min must be an integer');
  if (min < 0) throw new RangeError('min must be non-negative');
  if (min < 2) return 2;
  return isPrime(min) ? min : nextPrime(min - 1);
}
