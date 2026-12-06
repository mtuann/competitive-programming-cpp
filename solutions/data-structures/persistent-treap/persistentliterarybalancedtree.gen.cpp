// Generator for Luogu P5055: ./gen <seed> [small|edge|max]
// Input: n, then n lines "v opt ...", 0 <= v < i; opt 1 "p x" (insert x after position p, 0 <= p <= size),
// opt 2 "p" (erase position p), opt 3 "l r" (reverse), opt 4 "l r" (sum); every argument is XORed with the last answer.
// |x| < 1e6, n <= 2e5. The generator writes the real operations, simulating the answers to encode them.
// Edge cases (./gen k edge, k = 1..9; exit code 3 after the last):
//   1  the official sample (matches Luogu, 2026-12-05)      2  n = 2: insert into the empty version, then a sum
//   3  negative values: negative answers XORed in       4  inserts at the front (p = 0) and at the end (p = size)
//   5  reverse the whole sequence, length-1 ranges, the same range twice
//   6  branching: reversals of OLD versions, then sums on the old versions (they must not change)
//   7  erase down to the empty sequence, insert again; erase the first and the last element
//   8  3000 values 999999: a sum over 2^31                 9  nested reversals, then inserts / erases inside them
// Max shapes (n = 2e5, by seed % 4): 0 random operations on random old versions, values 0 (every answer is 0, so the
// XOR changes nothing); 1 1e5 inserts, then reversals and sums on recent versions, values 0; 2 random values, inserts
// at random positions, then reversals of random old versions, one sum at the very end; 3 values 0, every operation
// on a random version among all, long reversals.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
struct Op {
    int v, opt;
    long long a, b;
};
vector<Op> ops;
vector<vector<long long>> ver(1);  // simulated versions (small / edge only)
vector<int> vsz(1, 0);             // sizes of the versions (always)
bool simulate = true;

void add(int v, int opt, long long a, long long b = 0) {
    ops.push_back({v, opt, a, b});
    int s = vsz[v];
    vsz.push_back(opt == 1 ? s + 1 : opt == 2 ? s - 1 : s);
    if (!simulate) return;
    vector<long long> x = ver[v];
    if (opt == 1) x.insert(x.begin() + a, b);
    if (opt == 2) x.erase(x.begin() + (a - 1));
    if (opt == 3) reverse(x.begin() + (a - 1), x.begin() + b);
    ver.push_back(x);
}
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
void rand_op(int v, int x_lim, int kinds = 4) {  // one legal random operation on version v
    int s = vsz[v];
    int opt = s == 0 ? 1 : 1 + int(rng() % kinds);
    if (opt == 1) add(v, 1, rnd(0, s), x_lim ? rnd(-x_lim + 1, x_lim - 1) : 0);
    else if (opt == 2) add(v, 2, rnd(1, s));
    else {
        long long l = rnd(1, s), r = rnd(1, s);
        if (l > r) swap(l, r);
        add(v, opt, l, r);
    }
}
void print() {
    printf("%d\n", int(ops.size()));
    long long last = 0;
    for (size_t i = 0; i < ops.size(); ++i) {
        const Op& o = ops[i];
        if (o.opt == 2) printf("%d 2 %lld\n", o.v, o.a ^ last);
        else printf("%d %d %lld %lld\n", o.v, o.opt, o.a ^ last, o.b ^ last);
        if (o.opt == 4 && simulate) {
            long long s = 0;
            for (long long k = o.a - 1; k < o.b; ++k) s += ver[o.v][k];
            last = s;
        }
        // without simulation every answer is 0 (all values 0) or the query is the last line
    }
}
int cur() { return int(vsz.size()) - 1; }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 998244353ULL + 5);
    if (mode == "edge") {
        if (seed == 1) {
            add(0, 1, 0, 1), add(1, 1, 1, 2), add(2, 4, 1, 2), add(3, 1, 1, 3), add(4, 4, 1, 2);
            add(5, 3, 1, 3), add(6, 4, 1, 2), add(4, 1, 2, 4), add(8, 3, 1, 3), add(9, 4, 1, 4);
        } else if (seed == 2) {
            add(0, 1, 0, 999999), add(1, 4, 1, 1);
        } else if (seed == 3) {
            for (int i = 0; i < 6; ++i) add(cur(), 1, i, -999999 + i);
            for (int i = 0; i < 6; ++i) {
                add(cur(), 4, 1 + i / 2, 6);
                add(cur(), 3, 1, 6 - i);
            }
            add(cur(), 2, 3), add(cur(), 4, 1, 5);
        } else if (seed == 4) {
            for (int i = 0; i < 8; ++i) add(cur(), 1, i % 2 ? 0 : vsz[cur()], i * 3 - 7);
            add(cur(), 4, 1, 8), add(cur(), 4, 1, 1), add(cur(), 4, 8, 8);
        } else if (seed == 5) {
            for (int i = 0; i < 7; ++i) add(cur(), 1, i, i + 1);
            add(cur(), 3, 1, 7), add(cur(), 4, 1, 3), add(cur(), 3, 4, 4), add(cur(), 4, 4, 4);
            add(cur(), 3, 2, 6), add(cur(), 3, 2, 6), add(cur(), 4, 1, 2), add(cur(), 4, 6, 7);
        } else if (seed == 6) {
            for (int i = 0; i < 8; ++i) add(cur(), 1, i, 10 * (i + 1));
            int base = cur();
            for (int k = 0; k < 4; ++k) add(base, 3, 1 + k, 8 - k);
            for (int k = 1; k <= 8; ++k) add(base, 4, k, k);
            for (int k = 1; k <= 4; ++k) add(base + k, 4, 1, 4);
            add(base - 3, 4, 1, 5);
        } else if (seed == 7) {
            for (int i = 0; i < 4; ++i) add(cur(), 1, i, i + 5);
            add(cur(), 2, 1), add(cur(), 2, 3), add(cur(), 4, 1, 2), add(cur(), 2, 1), add(cur(), 2, 1);
            add(cur(), 1, 0, -3), add(cur(), 1, 1, 7), add(cur(), 4, 1, 2), add(cur(), 3, 1, 2), add(cur(), 2, 2),
                add(cur(), 4, 1, 1);
        } else if (seed == 8) {
            for (int i = 0; i < 3000; ++i) add(cur(), 1, rnd(0, i), 999999);
            add(cur(), 4, 1, 3000), add(cur(), 3, 1, 3000), add(cur(), 4, 2, 2999);
        } else if (seed == 9) {
            for (int i = 0; i < 10; ++i) add(cur(), 1, i, i + 1);
            add(cur(), 3, 1, 10), add(cur(), 3, 3, 8), add(cur(), 3, 4, 6);
            add(cur(), 1, 5, 100), add(cur(), 2, 4), add(cur(), 4, 1, 5), add(cur(), 3, 2, 9), add(cur(), 1, 0, -1),
                add(cur(), 2, 11), add(cur(), 4, 2, 9);
        } else {
            return 3;
        }
        print();
        return 0;
    }
    if (mode == "max") {
        const int N = 200000;
        simulate = false;
        int shape = int(seed % 4);
        if (shape == 0) {
            for (int i = 1; i <= N; ++i) rand_op(int(rng() % i), 0);
        } else if (shape == 1) {
            for (int i = 1; i <= N / 2; ++i) add(cur(), 1, rnd(0, i - 1), 0);
            while (cur() < N) {
                int v = max(N / 2, cur() - int(rng() % 50));
                long long l = rnd(1, 1000), r = rnd(vsz[v] - 1000, vsz[v]);
                add(v, rng() % 3 ? 3 : 4, l, r);
            }
        } else if (shape == 2) {
            for (int i = 1; i <= N / 2; ++i) add(cur(), 1, rnd(0, i - 1), rnd(-999999, 999999));
            while (cur() < N - 1) {
                int v = int(rnd(N / 2, cur()));
                long long l = rnd(1, vsz[v]), r = rnd(1, vsz[v]);
                if (l > r) swap(l, r);
                add(v, 3, l, r);
            }
            add(cur(), 4, 1, vsz[cur()]);
        } else {
            for (int i = 1; i <= 1000; ++i) add(cur(), 1, i - 1, 0);
            while (cur() < N) {
                int v = int(rng() % (cur() + 1));
                if (vsz[v] < 100) v = 1000;
                int s = vsz[v];
                int k = int(rng() % 4);
                if (k == 0) add(v, 1, rnd(0, s), 0);
                else if (k == 1) add(v, 2, rnd(1, s));
                else add(v, k == 2 ? 3 : 4, rnd(1, s / 10), rnd(s - s / 10, s));
            }
        }
        print();
        return 0;
    }
    // small: 6 to 20 operations: a few inserts, then random operations on random old versions (half of them on the
    // recent ones, so tags pile up on shared nodes); small values, sometimes near the limit and negative
    int n = 6 + int(rng() % 15);
    int lim = rng() % 3 ? 10 : 1000000;
    int build = 3 + int(rng() % 5);
    for (int i = 1; i <= build; ++i) add(cur(), 1, rnd(0, vsz[cur()]), rnd(-lim + 1, lim - 1));
    while (cur() < n) rand_op(rng() % 2 ? int(rnd(build / 2, cur())) : int(rnd(0, cur())), lim);
    print();
    return 0;
}
