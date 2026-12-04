// Problem: Queue Operate All Composite
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/queue_operate_all_composite
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/queueoperateallcomposite/
// Template: templates/data-structures/swag.cpp (two-stack queue with suffix folds), op = composition of affine maps.
// Idea: (a1, b1) then (a2, b2) is x -> a2 (a1 x + b1) + b2 = (a1 a2, a2 b1 + b2): associative, not commutative, no
// inverse in general use and not idempotent, so neither prefix differences nor a monotonic deque work; SWAG does.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using F = pair<long long, long long>;  // x -> first * x + second

F compose(const F &f, const F &g) {  // f first, then g
    return {f.first * g.first % MOD, (g.first * f.second + g.second) % MOD};
}

struct SWAG {
    vector<pair<F, F>> front;  // (map, composition of this map and every later map of the front stack), top = queue front
    vector<F> back;            // maps in queue order
    F back_fold{1, 0};         // composition of back[0..] in order; (1, 0) is the identity x -> x

    void push(const F &f) {
        back.push_back(f);
        back_fold = compose(back_fold, f);
    }

    void pop() {
        if (front.empty()) {
            for (int i = (int)back.size() - 1; i >= 0; --i) {
                F suffix = front.empty() ? back[i] : compose(back[i], front.back().second);
                front.emplace_back(back[i], suffix);
            }
            back.clear();
            back_fold = {1, 0};
        }
        front.pop_back();
    }

    F fold() const { return front.empty() ? back_fold : compose(front.back().second, back_fold); }
};

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    SWAG s;
    for (int i = 0; i < q; ++i) {
        int t;
        scanf("%d", &t);
        if (t == 0) {
            long long a, b;
            scanf("%lld %lld", &a, &b);
            s.push({a, b});
        } else if (t == 1) {
            s.pop();
        } else {
            long long x;
            scanf("%lld", &x);
            F f = s.fold();
            printf("%lld\n", (f.first * x + f.second) % MOD);
        }
    }
    return 0;
}
