// Stress test: SwagDeque (two stacks, split in half) vs a std::deque folded from front to back on every question, for
// string concatenation (shows any order mistake), composition of affine maps mod 998244353 (the Library Checker
// operation) and min. Also checks the amortized bound: total element moves of all splits <= 2 * (number of operations),
// on random sequences and on the alternating-pop sequence that makes "move everything" quadratic.
#define main template_demo_main
#include "swag-deque.cpp"
#undef main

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

// Counts the elements moved by splits: wraps split() through a derived type.
template <class T, class Op>
struct Counted : SwagDeque<T, Op> {
    long long moved = 0;
    Counted(T e, Op op) : SwagDeque<T, Op>(e, op) {}
    void pop_front() {
        if (this->L.empty()) moved += (long long)this->R.size();
        SwagDeque<T, Op>::pop_front();
    }
    void pop_back() {
        if (this->R.empty()) moved += (long long)this->L.size();
        SwagDeque<T, Op>::pop_back();
    }
};

template <class T, class Op, class Gen>
void run(Op op, T e, Gen gen, mt19937 &rng, int rounds) {
    for (int round = 0; round < rounds; ++round) {
        Counted<T, Op> q(e, op);
        deque<T> d;
        int ops = 1 + rng() % 80;
        for (int i = 0; i < ops; ++i) {
            int kind = rng() % 5;
            if (d.empty() && kind >= 2) kind = rng() % 2;
            if (kind == 0) {
                T x = gen();
                q.push_front(x);
                d.push_front(x);
            } else if (kind == 1) {
                T x = gen();
                q.push_back(x);
                d.push_back(x);
            } else if (kind == 2) {
                q.pop_front();
                d.pop_front();
            } else if (kind == 3) {
                q.pop_back();
                d.pop_back();
            }
            assert(q.size() == (int)d.size());
            assert(q.empty() == d.empty());
            assert(q.fold() == brute_fold(d, e, op));
        }
        assert(q.moved <= 2LL * ops);
    }
}

int main() {
    mt19937 rng(20261204);
    auto cat = [](const string &x, const string &y) { return x + y; };
    {
        // fixed case: the letters show every order mistake
        SwagDeque<string, decltype(cat)> q(string(), cat);
        assert(q.fold().empty() && q.empty());
        q.push_back("c");
        q.push_back("d");
        q.push_front("b");
        q.push_front("a");
        assert(q.fold() == "abcd");
        q.pop_front();  // L = [b, a] (a on top): pop a
        assert(q.fold() == "bcd");
        q.pop_front();  // pops b, L empty
        q.pop_front();  // L empty: split R = [c, d], k = 2: L = [c], R = [d]; pop c
        assert(q.fold() == "d");
        assert(q.L.empty() && q.R.size() == 1);
        q.push_front("x");
        assert(q.fold() == "xd");
        q.pop_back();   // pops d
        q.pop_back();   // R empty: split L = [x]
        assert(q.empty() && q.fold().empty());
        for (char ch = 'a'; ch <= 'e'; ++ch) q.push_front(string(1, ch));  // deque e d c b a
        q.pop_back();  // R empty: k = 5, R gets ceil(5/2) = 3 (c b a), L keeps 2 (e d); pop a
        assert(q.L.size() == 2 && q.R.size() == 2);
        assert(q.fold() == "edcb");
    }
    run<string>(cat, string(), [&] { return string(1, char('a' + rng() % 3)); }, rng, 3000);

    const long long MOD = 998244353;
    using F = pair<long long, long long>;
    auto compose = [&](const F &f, const F &g) { return F{f.first * g.first % MOD, (g.first * f.second + g.second) % MOD}; };
    run<F>(compose, F{1, 0}, [&] { return F{1 + (long long)(rng() % (MOD - 1)), (long long)(rng() % MOD)}; }, rng, 2000);

    auto mn = [](int x, int y) { return min(x, y); };
    run<int>(mn, INT_MAX, [&] { return (int)(rng() % 100); }, rng, 1000);

    {
        // alternating pops from both ends: half-splits keep the total linear
        auto plus = [](long long x, long long y) { return x + y; };
        Counted<long long, decltype(plus)> q(0LL, plus);
        const int n = 100000;
        long long ops = 0;
        for (int i = 0; i < n; ++i) q.push_back(i), ++ops;
        for (int i = 0; i < n; ++i) {
            if (i % 2) q.pop_back();
            else q.pop_front();
            ++ops;
        }
        assert(q.empty());
        assert(q.moved <= 2 * ops);
    }
    return 0;
}
