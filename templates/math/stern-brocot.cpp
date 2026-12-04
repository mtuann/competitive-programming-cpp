// Template: Continued fractions and the Stern-Brocot tree (run-length walks in O(log) steps)
// Signal: "the best fraction with numerator / denominator at most N", "the fraction with the smallest
//         denominator strictly between two fractions", "the L/R path to p/q", exact rational comparisons.
// Assumes: fractions are p/q with p >= 0, q >= 0 and gcd(p, q) = 1 (inputs may be unreduced where stated);
//          1/0 stands for +infinity, 0/1 for zero; values up to 10^18 (every product is taken in __int128).
//          Continued fractions are [a0; a1, ..., ak] with a0 >= 0 and a1..ak >= 1 (Euclid's quotients).
// Exposes: continued_fraction(p, q), convergents(a), sb_encode(p, q) / sb_decode(path) (run-length paths
//          from the root 1/1; decode returns the node's bounds lo, hi with node = lo + hi), sb_lca,
//          sb_ancestor, best_bounds(x, y, max_p, max_q), simplest_between(lo, hi).
// Complexity: O(log max(p, q)) arithmetic operations per call (the number of continued-fraction terms).
// Main trap: walking the tree one step at a time (O(p + q) steps for p/1), and products of two values
//            near 10^9..10^18 in long long; both are avoided here.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/continued-fractions-stern-brocot/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/continued-fractions-stern-brocot/rational-approximation/

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

using i128 = __int128;

struct Frac {
    long long p, q;  // p / q; q = 0 means +infinity
};
Frac operator+(Frac a, Frac b) { return {a.p + b.p, a.q + b.q}; }       // the mediant
Frac step(Frac a, long long k, Frac b) { return {a.p + k * b.p, a.q + k * b.q}; }  // a + k * b
// sign of a - b: -1, 0 or 1
int cmp(Frac a, Frac b) {
    i128 l = (i128)a.p * b.q, r = (i128)b.p * a.q;
    return l < r ? -1 : (l > r ? 1 : 0);
}

// Euclid's quotients of p / q (q >= 1): p / q = [a0; a1, ..., ak].
vector<long long> continued_fraction(long long p, long long q) {
    vector<long long> a;
    while (q != 0) {
        a.push_back(p / q);
        p %= q;
        swap(p, q);
    }
    return a;
}

// Convergents p_i / q_i of [a0; a1, ...]: p_i = a_i p_{i-1} + p_{i-2}, starting from 0/1 and 1/0.
vector<Frac> convergents(const vector<long long>& a) {
    vector<Frac> c;
    Frac prev2 = {0, 1}, prev1 = {1, 0};
    for (long long ai : a) {
        Frac cur = step(prev2, ai, prev1);
        c.push_back(cur);
        prev2 = prev1;
        prev1 = cur;
    }
    return c;
}

// Path from the root 1/1 to p/q (p, q >= 1, coprime) as runs ('R' or 'L', length >= 1).
vector<pair<char, long long>> sb_encode(long long p, long long q) {
    vector<long long> a = continued_fraction(p, q);
    a.back() -= 1;  // the root 1/1 already uses one step of the last run
    vector<pair<char, long long>> path;
    for (size_t i = 0; i < a.size(); ++i)
        if (a[i] > 0) path.push_back({i % 2 == 0 ? 'R' : 'L', a[i]});
    return path;
}

// Follow a run-length path from the root; returns the bounds {lo, hi}, the node itself is lo + hi.
pair<Frac, Frac> sb_decode(const vector<pair<char, long long>>& path) {
    Frac lo = {0, 1}, hi = {1, 0};
    for (auto [c, n] : path) {
        if (c == 'R') lo = step(lo, n, hi);  // n moves right: lo becomes lo + n * hi
        else hi = step(hi, n, lo);            // n moves left:  hi becomes hi + n * lo
    }
    return {lo, hi};
}

long long sb_depth(const vector<pair<char, long long>>& path) {
    long long d = 0;
    for (auto& r : path) d += r.second;
    return d;
}

// Lowest common ancestor: the longest common prefix of the two paths.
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

// Ancestor of a at depth k (the root has depth 0); {0, 0} if a is shallower than k.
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

// Largest fraction <= x/y and smallest fraction >= x/y among reduced p/q with p <= max_p, 1 <= q <= max_q
// (x >= 0, y >= 1, x/y may be unreduced). Fallbacks: 0/1 below everything, 1/0 above everything.
// Walks the Stern-Brocot tree toward x/y; each loop makes one maximal run to the right, then to the left.
pair<Frac, Frac> best_bounds(long long x, long long y, long long max_p, long long max_q) {
    Frac target = {x, y}, lo = {0, 1}, hi = {1, 0};
    auto fits = [&](Frac f, Frac d) {  // largest k >= 0 with f + k * d inside the box
        long long k = 2'000'000'000'000'000'000;
        if (d.p > 0) k = min(k, (max_p - f.p) / d.p);
        if (d.q > 0) k = min(k, (max_q - f.q) / d.q);
        return max(k, 0LL);
    };
    while (true) {
        // right: largest k with lo + k * hi <= x/y, i.e. k * (hi.p y - x hi.q) <= x lo.q - lo.p y
        i128 num = (i128)x * lo.q - (i128)lo.p * y, den = (i128)hi.p * y - (i128)x * hi.q;
        long long k1 = (long long)min<i128>(num / den, fits(lo, hi));
        lo = step(lo, k1, hi);
        if (cmp(lo, target) == 0) return {lo, lo};
        // left: largest k with hi + k * lo >= x/y, i.e. k * (x lo.q - lo.p y) <= hi.p y - x hi.q
        num = (i128)hi.p * y - (i128)x * hi.q, den = (i128)x * lo.q - (i128)lo.p * y;
        long long k2 = (long long)min<i128>(num / den, fits(hi, lo));
        hi = step(hi, k2, lo);
        if (cmp(hi, target) == 0) return {hi, hi};
        if (k1 == 0 && k2 == 0) return {lo, hi};  // the mediant lo + hi leaves the box
    }
}

// The simplest fraction strictly between a and b (a < b, b may be 1/0): smallest denominator, and among
// those the smallest numerator. It is the first node of the walk that falls inside (a, b).
Frac simplest_between(Frac a, Frac b) {
    Frac lo = {0, 1}, hi = {1, 0};
    while (true) {
        Frac m = lo + hi;
        if (cmp(m, a) <= 0) {  // go right while lo + k * hi <= a
            i128 num = (i128)a.p * lo.q - (i128)lo.p * a.q, den = (i128)hi.p * a.q - (i128)a.p * hi.q;
            lo = step(lo, (long long)(num / den), hi);
        } else if (cmp(m, b) >= 0) {  // go left while hi + k * lo >= b
            i128 num = (i128)hi.p * b.q - (i128)b.p * hi.q, den = (i128)b.p * lo.q - (i128)lo.p * b.q;
            hi = step(hi, (long long)(num / den), lo);
        } else {
            return m;
        }
    }
}

int main() {
    // 415/93 = [4; 2, 6, 7], convergents 4/1, 9/2, 58/13, 415/93
    for (long long a : continued_fraction(415, 93)) cout << a << ' ';
    cout << '\n';
    for (Frac c : convergents(continued_fraction(415, 93))) cout << c.p << '/' << c.q << ' ';
    cout << '\n';
    // numerators and denominators at most 50: 49/11 <= 415/93 <= 9/2
    auto [lo, hi] = best_bounds(415, 93, 50, 50);
    cout << lo.p << '/' << lo.q << ' ' << hi.p << '/' << hi.q << '\n';
    // path to 3/5 is L R L; the simplest fraction in (1/3, 1/2) is 2/5
    for (auto [c, n] : sb_encode(3, 5)) cout << c << n << ' ';
    Frac s = simplest_between({1, 3}, {1, 2});
    cout << "| " << s.p << '/' << s.q << '\n';
    return 0;
}
