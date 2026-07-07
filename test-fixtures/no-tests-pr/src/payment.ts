// Source change with no accompanying tests, used to exercise the
// no_tests_changed rule.
export function chargeCard(amount: number): { ok: boolean } {
  if (amount <= 0) {
    return { ok: false };
  }
  return { ok: true };
}
