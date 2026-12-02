// Interactive problems: a query helper that flushes and stops on the judge's -1, an answer helper, and
// binary search on a monotone predicate whose values come from the judge.
// The judge is another program: it reads what you print and prints replies you must read. Output is buffered,
// so every query must be flushed (endl or cout.flush()) before you wait for the reply, or both programs wait
// forever (Idleness limit exceeded). Reading cin flushes cout only while cin is tied to cout: the usual fast-IO
// line cin.tie(nullptr) removes that, so with it a query ending in '\n' is never sent. A reply of -1 means your last query was invalid or over the budget: exit at
// once, or the judge's next line is read as data and the verdict becomes a misleading Wrong Answer.
// Assumes: positions are the judge's 1-based inclusive ones (the protocol fixes them); first_true searches the inclusive [lo, hi] (justified: the answer is always inside).
// Usage:
//   long long s = ask(l, r);                                    // prints "? l r", flushes, reads the reply
//   int x = first_true(lo, hi, [&](int m) { return ...; });     // <= ceil(log2(hi - lo + 1)) predicate calls
//   answer(x);                                                  // prints "! x", flushes
// main solves Codeforces 1520F1 "Guess the K-th Zero (Easy version)".

#include <cstdlib>
#include <iostream>

using namespace std;

// Ask "? l r", flush, and return the judge's reply. Exits on -1 (invalid query or too many queries).
long long ask(int l, int r) {
    cout << "? " << l << ' ' << r << endl;  // endl = '\n' + flush
    long long reply;
    if (!(cin >> reply) || reply == -1) exit(0);
    return reply;
}

void answer(int x) { cout << "! " << x << endl; }

// Smallest m in [lo, hi] with pred(m) true, for a monotone pred (false ... false true ... true) with pred(hi) true.
// pred is called at most ceil(log2(hi - lo + 1)) times, never on hi itself (pred(hi) is assumed true).
template <class Pred>
int first_true(int lo, int hi, Pred pred) {
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (pred(mid)) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

int main() {
    int n, t;
    cin >> n >> t;  // t = 1 in the easy version
    while (t--) {
        int k;
        cin >> k;
        // zeros in [1, m] = m - (sum of [1, m]); the k-th zero is the first m with at least k zeros.
        int pos = first_true(1, n, [&](int m) { return m - ask(1, m) >= k; });
        answer(pos);
    }
    return 0;
}
