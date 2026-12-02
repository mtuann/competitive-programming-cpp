// Problem: Guess the K-th Zero (Easy version)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1520/F1
// Topic: interactive problems, binary search with sum queries
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/interactive-problems/
// Idea: the number of zeros in [1, m] is m - (sum of [1, m]) and grows with m, so the k-th zero is the first m
// with at least k zeros: binary search with "? 1 m" queries, ceil(log2 n) <= 18 of the allowed 20. Flush every
// query (endl) and stop on -1. Interactive, so there is no brute force / generator kit: test it locally with
// templates/advanced/local-interactor.cpp (see the topic page, section Generate Tests And Compare).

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
