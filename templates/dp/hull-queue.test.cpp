// Stress test: UndoHull (any interleaving of push and undo) and HullQueue (push back, pop front) against scanning
// every live line; the worst case for undo records (a line that removes the whole hull, pushed and undone 2e5
// times); JOI 2026 Baker solved with HullQueue, checked on the three statement samples and against a brute force
// over all subsets of customers.
#define main template_demo_main
#include "hull-queue.cpp"
#undef main

#include <algorithm>
#include <climits>
#include <deque>
#include <random>

using Line = UndoHull::Line;

static long long brute_min(const vector<Line> &ls, long long x) {
    long long best = LLONG_MAX;
    for (auto &l : ls) best = min(best, l.eval(x));
    return best;
}

static long long floor_div(long long a, long long b) {  // b > 0
    return a / b - ((a % b != 0) && (a < 0));
}

// JOI 2026 Baker: sorted T, deadline Y_i = T_i + L; a plan (A, B) sees the customers with T_i <= B <= Y_i, the
// index range [l, r). Serving the k latest deadlines in order is optimal, and k works iff
// k <= (Y_i - B) / A + r - 1 - i for every i in [l, r): the answer is min(r - l, floor((V - B) / A) + r - 1) with
// V = min over the window of (Y_i - A * i), i.e. the line y = -i * x + Y_i at x = A.
static vector<long long> baker(long long L, const vector<long long> &T, const vector<pair<long long, long long>> &plans) {
    int Q = (int)plans.size();
    vector<int> ord(Q);
    for (int q = 0; q < Q; ++q) ord[q] = q;
    sort(ord.begin(), ord.end(), [&](int a, int b) { return plans[a].second < plans[b].second; });
    vector<long long> ans(Q);
    HullQueue hq;
    int ql = 0, qr = 0;
    for (int q : ord) {
        auto [A, B] = plans[q];
        int r = (int)(upper_bound(T.begin(), T.end(), B) - T.begin());
        int l = (int)(lower_bound(T.begin(), T.end(), B - L) - T.begin());
        while (qr < r) hq.push(-qr, T[qr] + L), ++qr;
        while (ql < l) hq.pop(), ++ql;
        if (l >= r) { ans[q] = 0; continue; }
        long long V = hq.query(A);
        ans[q] = min<long long>(r - l, floor_div(V - B, A) + r - 1);
    }
    return ans;
}

static long long baker_brute(long long L, const vector<long long> &T, long long A, long long B) {
    int M = (int)T.size(), best = 0;
    for (int mask = 0; mask < (1 << M); ++mask) {
        long long t = B;
        bool ok = true;
        for (int i = 0; i < M && ok; ++i)  // a feasible set is feasible in deadline order (exchange argument)
            if (mask >> i & 1) {
                if (T[i] > B) ok = false;
                t += A;
                if (t > T[i] + L) ok = false;
            }
        if (ok) best = max(best, __builtin_popcount(mask));
    }
    return best;
}

int main() {
    mt19937_64 rng(2026);
    {  // UndoHull with random push / undo interleavings (a DFS-like stack), slopes strictly decreasing on the stack
        for (int it = 0; it < 2000; ++it) {
            long long V = it % 2 ? 5 : 1000000;
            UndoHull h;
            vector<Line> live;
            for (int step = 0; step < 60; ++step) {
                if (!live.empty() && rng() % 3 == 0) {
                    h.undo();
                    live.pop_back();
                } else {
                    long long m = live.empty() ? V : live.back().m - 1 - (long long)(rng() % 3);
                    long long b = (long long)(rng() % (2 * V * V + 1)) - V * V;
                    h.push(m, b);
                    live.push_back({m, b});
                }
                assert(h.size() == (int)live.size());
                if (!live.empty())
                    for (int k = 0; k < 4; ++k) {
                        long long x = (long long)(rng() % (4 * V + 1)) - 2 * V;
                        assert(h.query(x) == brute_min(live, x));
                    }
            }
        }
    }
    {  // HullQueue against a deque of lines
        for (int it = 0; it < 2000; ++it) {
            long long V = it % 2 ? 5 : 1000000;
            HullQueue q;
            deque<Line> live;
            long long next_m = V;
            for (int step = 0; step < 80; ++step) {
                if (!live.empty() && rng() % 5 < 2) {
                    q.pop();
                    live.pop_front();
                } else {
                    long long b = (long long)(rng() % (2 * V * V + 1)) - V * V;
                    q.push(next_m, b);
                    live.push_back({next_m, b});
                    next_m -= 1 + (long long)(rng() % 3);
                }
                assert(q.size() == (int)live.size());
                if (!live.empty()) {
                    vector<Line> v(live.begin(), live.end());
                    for (int k = 0; k < 3; ++k) {
                        long long x = (long long)(rng() % (4 * V + 1)) - 2 * V;
                        assert(q.query(x) == brute_min(v, x));
                    }
                }
            }
        }
    }
    {  // worst case for "save the popped lines": n lines on the hull, then a line that removes all but the first,
       // pushed and undone 2e5 times. Binary search makes each push O(log n); a pop loop would do 4e10 steps.
        const int n = 200000;
        UndoHull h;
        for (int i = 0; i < n; ++i) h.push(-i, (long long)i * i);  // y = -i x + i^2: all on the envelope
        for (int rep = 0; rep < 200000; ++rep) {
            h.push(-n, -4000000000000LL);  // far below: only h[0] stays
            assert(h.sz == 2);
            h.undo();
            assert(h.sz == n);
        }
        assert(h.query(0) == 0 && h.query(2 * (n - 1)) == -(long long)(n - 1) * (n - 1));
    }
    {  // Baker, the three samples of the statement
        assert((baker(6, {0, 2, 3, 8}, {{2, 3}, {1, 6}, {3, 3}, {4, 7}}) == vector<long long>{3, 2, 2, 0}));
        assert((baker(12, {1, 2, 4, 8, 10}, {{1, 12}, {3, 10}, {3, 11}, {15, 10}}) == vector<long long>{5, 4, 3, 0}));
        assert((baker(272273, {5, 9, 209, 8128, 17202, 50102},
                      {{164, 9}, {11, 24}, {835, 9267}, {2, 256}, {2, 314156}, {18475, 142}, {1826, 18978}, {44757, 1},
                       {4, 1646}, {218, 44}}) == vector<long long>{2, 2, 4, 3, 1, 2, 5, 0, 3, 2}));
    }
    {  // Baker, random small cases against all subsets
        for (int it = 0; it < 3000; ++it) {
            int M = 1 + (int)(rng() % 10), Q = 1 + (int)(rng() % 10);
            long long C = it % 2 ? 12 : 60, L = 1 + (long long)(rng() % C);
            vector<long long> T(M);
            for (auto &t : T) t = (long long)(rng() % C);
            sort(T.begin(), T.end());
            vector<pair<long long, long long>> plans(Q);
            for (auto &[A, B] : plans) A = 1 + (long long)(rng() % 8), B = (long long)(rng() % (2 * C));
            auto got = baker(L, T, plans);
            for (int q = 0; q < Q; ++q) assert(got[q] == baker_brute(L, T, plans[q].first, plans[q].second));
        }
    }
    {  // Baker at the limits of the values: L, T near 2e12, A, B near 4e12, indices near 2e6 (|A * i| ~ 8e18)
        int M = 2000000;
        vector<long long> T(M);
        for (int i = 0; i < M; ++i) T[i] = 2000000000000LL - (M - 1 - i);
        long long L = 2000000000000LL;
        auto got = baker(L, T, {{4000000000000LL, 2000000000000LL}, {1, 2000000000000LL}, {1500000, 2000000000000LL}});
        // plan 1: A = 4e12 > Y_i - B = 2e12 - small: nobody. plan 2: A = 1, everyone fits (deadline >= B + M).
        assert(got[0] == 0 && got[1] == M);
        // plan 3: A = 1.5e6 (about 1.33e6 customers fit); feasibility of k is monotone, so binary search k
        // with an exact O(M) check of the k latest customers
        auto feasible = [&](long long k) {
            for (long long i = M - k; i < M; ++i)
                if (T[i] + L < 2000000000000LL + 1500000 * (i - (M - k) + 1)) return false;
            return true;
        };
        long long lo = 0, hi = M;
        while (lo < hi) {
            long long mid = (lo + hi + 1) / 2;
            if (feasible(mid)) lo = mid;
            else hi = mid - 1;
        }
        long long best = lo;
        assert(best > 0 && best < M);
        assert(got[2] == best);
    }
    cout << "hull-queue: all tests passed\n";
    return 0;
}
