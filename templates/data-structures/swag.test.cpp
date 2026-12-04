// Stress test: SWAG (two-stack queue with fold) vs a plain deque folded from front to back on every question, for
// three operations: string concatenation (shows any order mistake), composition of affine maps mod 998244353
// (the Library Checker operation) and min (idempotent, where any order passes).
#define main template_demo_main
#include "swag.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <deque>
#include <random>
#include <string>

template <class T, class Op>
T brute_fold(const deque<T> &d, T e, Op op) {
    T acc = e;
    for (const T &x : d) acc = op(acc, x);
    return acc;
}

template <class T, class Op, class Gen>
void run(Op op, T e, Gen gen, mt19937 &rng, int rounds) {
    for (int round = 0; round < rounds; ++round) {
        SWAG<T, Op> q(e, op);
        deque<T> d;
        int ops = 1 + rng() % 60;
        for (int i = 0; i < ops; ++i) {
            int kind = rng() % 3;
            if (kind == 0 || d.empty()) {
                T x = gen();
                q.push(x);
                d.push_back(x);
            } else if (kind == 1) {
                q.pop();
                d.pop_front();
            }
            assert(q.size() == (int)d.size());
            assert(q.empty() == d.empty());
            assert(q.fold() == brute_fold(d, e, op));
        }
    }
}

int main() {
    mt19937 rng(20261204);
    {
        // empty queue: the fold is the identity; push, pop back to empty
        auto cat = [](const string &x, const string &y) { return x + y; };
        SWAG<string, decltype(cat)> q(string(), cat);
        assert(q.fold().empty() && q.empty());
        q.push("a");
        q.push("b");
        q.push("c");
        assert(q.fold() == "abc");
        q.pop();  // moves c, b, a: suffix folds "c", "bc", "abc" bottom to top, then pops "a"
        assert(q.fold() == "bc");
        q.push("d");
        assert(q.fold() == "bcd");  // front suffix "bc" glued BEFORE the back fold "d"
        q.pop();
        q.pop();
        assert(q.fold() == "d");
        q.pop();
        assert(q.fold().empty() && q.size() == 0);
    }
    {
        auto cat = [](const string &x, const string &y) { return x + y; };
        run<string>(cat, string(), [&]() { return string(1, char('a' + rng() % 3)); }, rng, 2000);
    }
    {
        const long long MOD = 998244353;
        using F = pair<long long, long long>;
        auto compose = [&](const F &f, const F &g) { return F{f.first * g.first % MOD, (g.first * f.second + g.second) % MOD}; };
        run<F>(compose, F{1, 0}, [&]() { return F{1 + rng() % (MOD - 1), rng() % MOD}; }, rng, 2000);
        run<F>(compose, F{1, 0}, [&]() { return F{1 + rng() % 3, rng() % 3}; }, rng, 2000);
    }
    {
        auto mn = [](long long x, long long y) { return min(x, y); };
        run<long long>(mn, LLONG_MAX, [&]() { return (long long)(rng() % 5); }, rng, 1000);
    }
    {
        // amortized cost: count op calls over a long run; every element is moved at most once
        long long calls = 0;
        auto add = [&](long long x, long long y) { ++calls; return x + y; };
        SWAG<long long, decltype(add)> q(0, add);
        int pushes = 0, folds = 0;
        for (int i = 0; i < 200000; ++i) {
            if (q.empty() || rng() % 2) {
                q.push(1);
                ++pushes;
            } else {
                q.pop();
            }
            q.fold();
            ++folds;
        }
        assert(calls <= 2LL * pushes + folds);
    }
    return 0;
}
