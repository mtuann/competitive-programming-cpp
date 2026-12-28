// Template: interactive problems: a query helper that flushes and stops on the judge's -1, an answer helper,
//           and binary search on a monotone predicate whose values come from the judge.
// Signal: "this is an interactive problem", "print ? ..., then read the reply", at most Q queries.
// Assumes: positions are the judge's 1-based inclusive ones, used as the protocol states them; first_true uses the Binary Search idiom: l bad, r good, answer in (l, r]; for positions 1..n call first_true(0, n, pred) (0 is a virtual bad).
// Exposes: ask(l, r) prints "? l r", flushes, reads the reply; answer(x) prints "! x", flushes;
//          first_true(l, r, [&](int m) { return ...; }) -> the first good position.
// Complexity: at most ceil(log2(r - l)) predicate calls in first_true.
// Main trap: a missing flush. Output is buffered, so every query must be flushed (endl or cout.flush()) before you wait for the reply, or both programs wait forever (Idleness limit exceeded). Reading cin flushes cout only while cin is tied to cout: the usual fast-IO
//            line cin.tie(nullptr) removes that, so with it a query ending in '\n' is never sent. In many problems a reply of -1 means your last query was invalid or over the budget (some judges give plain Wrong Answer instead): exit at
//            once, or the judge's next line is read as data and the verdict becomes a misleading Wrong Answer.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/interactive-problems/
// main solves Codeforces 1520F1 "Guess the K-th Zero (Easy version)".

#include <cstdlib>
#include <iostream>

using namespace std;

// Ask "? l r", flush, and return the judge's reply. Exits on -1 (where the problem uses it: invalid query or too many queries).
long long ask(int l, int r) {
    cout << "? " << l << ' ' << r << endl;  // endl = '\n' + flush
    long long reply;
    if (!(cin >> reply) || reply == -1) exit(0);
    return reply;
}

void answer(int x) { cout << "! " << x << endl; }

// Same idiom as the Binary Search template: l is bad, r is good, the first true m is in (l, r]; monotone pred.
// pred is called only strictly inside (l, r), at most ceil(log2(r - l)) times; l and r may be virtual (never asked).
template <class Pred>
int first_true(int l, int r, Pred pred) {
    while (r - l > 1) {
        int mid = l + (r - l) / 2;
        if (pred(mid)) r = mid;
        else l = mid;
    }
    return r;
}

int main() {
    int n, t;
    cin >> n >> t;  // t = 1 in the easy version
    while (t--) {
        int k;
        cin >> k;
        // zeros in [1, m] = m - (sum of [1, m]); the k-th zero is the first m with at least k zeros.
        int pos = first_true(0, n, [&](int m) { return m - ask(1, m) >= k; });  // 0: virtual bad, n: good
        answer(pos);
    }
    return 0;
}
