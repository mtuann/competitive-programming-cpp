// Problem: Deque Operate All Composite
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/deque_operate_all_composite
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/amortized-analysis/dequeoperateallcomposite/
// Template: templates/data-structures/swag-deque.cpp (two stacks with folds, split in half when a pop finds its side
// empty), op = composition of affine maps.
// Idea: each pop that finds its side empty moves ceil(k/2) of the k elements on the other side and rebuilds both
// folds in O(k); with the potential |L| - |R| in absolute value every operation costs at most 2 amortized, so the
// whole run is O(Q) (proof on the Amortized Analysis page).

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using F = pair<long long, long long>;  // x -> first * x + second

F compose(const F &f, const F &g) {  // f first, then g
    return {f.first * g.first % MOD, (g.first * f.second + g.second) % MOD};
}

vector<F> L, R, FL, FR;  // deque = L.back(), ..., L[0], R[0], ..., R.back(); FL / FR = folds in deque order

void rebuild() {
    FL.clear();
    FR.clear();
    for (const F &x : L) FL.push_back(FL.empty() ? x : compose(x, FL.back()));
    for (const F &x : R) FR.push_back(FR.empty() ? x : compose(FR.back(), x));
}

void split(vector<F> &from, vector<F> &to) {  // from: k > 0 elements, to: empty
    int k = (int)from.size(), keep = k / 2;
    to.assign(from.rbegin() + keep, from.rend());
    from.erase(from.begin(), from.end() - keep);
    rebuild();
}

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    while (q--) {
        int t;
        scanf("%d", &t);
        if (t == 0 || t == 1) {
            long long a, b;
            scanf("%lld %lld", &a, &b);
            F x{a, b};
            if (t == 0) L.push_back(x), FL.push_back(FL.empty() ? x : compose(x, FL.back()));
            else R.push_back(x), FR.push_back(FR.empty() ? x : compose(FR.back(), x));
        } else if (t == 2) {
            if (L.empty()) split(R, L);
            L.pop_back(), FL.pop_back();
        } else if (t == 3) {
            if (R.empty()) split(L, R);
            R.pop_back(), FR.pop_back();
        } else {
            long long x;
            scanf("%lld", &x);
            F f{1, 0};
            if (!FL.empty()) f = FL.back();
            if (!FR.empty()) f = compose(f, FR.back());
            printf("%lld\n", (f.first * x + f.second) % MOD);
        }
    }
    return 0;
}
