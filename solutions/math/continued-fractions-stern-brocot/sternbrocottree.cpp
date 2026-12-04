// Problem: Stern-Brocot Tree
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/stern_brocot_tree
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/continued-fractions-stern-brocot/stern-brocot-tree/
// Limits: T <= 10^5 queries; fractions in the input are reduced with 1 <= a, b <= 10^9; run lengths <= 10^9.
//         ENCODE_PATH a b: the run-length L/R path from 1/1; DECODE_PATH k c n ...: the fraction;
//         LCA a b c d; ANCESTOR k a b (depth k >= 1, the root has depth 0; -1 if a/b is shallower);
//         RANGE a b: the open interval of the subtree (0 = "0 1", +infinity = "1 0").
// Idea: the path to a/b is its continued fraction [a0; a1, ..., ak] read as R^a0 L^a1 R^a2 ... with the last
//       run shortened by one; a run of n moves changes one bound: lo += n * hi or hi += n * lo.
//       Every query is O(log 10^9) arithmetic steps.

#include <algorithm>
#include <cstdio>
#include <string_view>
#include <utility>
#include <vector>

using namespace std;

struct Frac {
    long long p, q;
};
Frac operator+(Frac a, Frac b) { return {a.p + b.p, a.q + b.q}; }
Frac step(Frac a, long long k, Frac b) { return {a.p + k * b.p, a.q + k * b.q}; }

vector<long long> continued_fraction(long long p, long long q) {
    vector<long long> a;
    while (q != 0) {
        a.push_back(p / q);
        p %= q;
        swap(p, q);
    }
    return a;
}
vector<pair<char, long long>> sb_encode(long long p, long long q) {
    vector<long long> a = continued_fraction(p, q);
    a.back() -= 1;
    vector<pair<char, long long>> path;
    for (size_t i = 0; i < a.size(); ++i)
        if (a[i] > 0) path.push_back({i % 2 == 0 ? 'R' : 'L', a[i]});
    return path;
}
pair<Frac, Frac> sb_decode(const vector<pair<char, long long>>& path) {
    Frac lo = {0, 1}, hi = {1, 0};
    for (auto [c, n] : path) {
        if (c == 'R') lo = step(lo, n, hi);
        else hi = step(hi, n, lo);
    }
    return {lo, hi};
}
long long sb_depth(const vector<pair<char, long long>>& path) {
    long long d = 0;
    for (auto& r : path) d += r.second;
    return d;
}
Frac sb_lca(Frac a, Frac b) {
    auto pa = sb_encode(a.p, a.q), pb = sb_encode(b.p, b.q);
    vector<pair<char, long long>> common;
    for (size_t i = 0; i < min(pa.size(), pb.size()); ++i) {
        if (pa[i].first != pb[i].first) break;
        common.push_back({pa[i].first, min(pa[i].second, pb[i].second)});
        if (pa[i].second != pb[i].second) break;
    }
    auto [lo, hi] = sb_decode(common);
    return lo + hi;
}
Frac sb_ancestor(Frac a, long long k) {
    auto pa = sb_encode(a.p, a.q);
    if (sb_depth(pa) < k) return {0, 0};
    vector<pair<char, long long>> prefix;
    for (auto [c, n] : pa) {
        if (k == 0) break;
        prefix.push_back({c, min(n, k)});
        k -= min(n, k);
    }
    auto [lo, hi] = sb_decode(prefix);
    return lo + hi;
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char cmd[32];
    while (t--) {
        scanf("%31s", cmd);
        string_view s = cmd;
        if (s == "ENCODE_PATH") {
            long long a, b;
            scanf("%lld %lld", &a, &b);
            auto path = sb_encode(a, b);
            printf("%d", (int)path.size());
            for (auto [c, n] : path) printf(" %c %lld", c, n);
            printf("\n");
        } else if (s == "DECODE_PATH") {
            int k;
            scanf("%d", &k);
            vector<pair<char, long long>> path(k);
            for (auto& [c, n] : path) scanf(" %c %lld", &c, &n);
            auto [lo, hi] = sb_decode(path);
            Frac f = lo + hi;
            printf("%lld %lld\n", f.p, f.q);
        } else if (s == "LCA") {
            long long a, b, c, d;
            scanf("%lld %lld %lld %lld", &a, &b, &c, &d);
            Frac f = sb_lca({a, b}, {c, d});
            printf("%lld %lld\n", f.p, f.q);
        } else if (s == "ANCESTOR") {
            long long k, a, b;
            scanf("%lld %lld %lld", &k, &a, &b);
            Frac f = sb_ancestor({a, b}, k);
            if (f.q == 0) printf("-1\n");
            else printf("%lld %lld\n", f.p, f.q);
        } else {  // RANGE
            long long a, b;
            scanf("%lld %lld", &a, &b);
            auto [lo, hi] = sb_decode(sb_encode(a, b));
            printf("%lld %lld %lld %lld\n", lo.p, lo.q, hi.p, hi.q);
        }
    }
    return 0;
}
