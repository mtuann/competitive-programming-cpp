// Generator for Luogu P3835: ./gen <seed> [small|edge|max]
// Input: n, then n lines "v opt x" with 0 <= v < i, 1 <= opt <= 6, |x| <= 1e9, n <= 5e5. Operation 4 (the x-th
// smallest) is only generated with 1 <= x <= size of version v (the statement does not define other x).
// Edge cases (./gen k edge, k = 1..9; exit code 3 after the last):
//   1  the official sample
//   2  queries on the empty version 0: rank 1, predecessor -2^31+1, successor 2^31-1
//   3  erasing a value that is absent (the operation is ignored), then queries
//   4  duplicates: insert 5 three times, erase once, rank / k-th / predecessor / successor around 5
//   5  values -1e9 and 1e9: predecessor and successor at the borders
//   6  branching: inserts and erases on OLD versions, queries on all of them
//   7  all values equal (one key 2000 times), erases and k-th
//   8  2000 increasing inserts on the newest version, then queries     9  the same, decreasing
// Max shapes (n = 5e5, by seed % 4): 0 random operations on random old versions, |x| <= 1e9; 1 keys in [-5, 5] (many
// duplicates, erases succeed); 2 increasing inserts on the newest version, then queries on random versions;
// 3 a chain of 2.5e5 inserts, then operations on random old versions.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
vector<int> lo(1, 0);              // a lower bound on the size of each version (exact when simulating)
vector<vector<int>> ver(1);        // simulated versions (small / edge)
bool simulate = true;
vector<string> lines;

long long rnd(long long a, long long b) { return a + (long long)(rng() % (unsigned long long)(b - a + 1)); }
void add(int v, int opt, int x) {
    lines.push_back(to_string(v) + " " + to_string(opt) + " " + to_string(x));
    int s = lo[v];
    if (simulate) {
        vector<int> a = ver[v];
        if (opt == 1) a.insert(lower_bound(a.begin(), a.end(), x), x);
        if (opt == 2) {
            auto it = lower_bound(a.begin(), a.end(), x);
            if (it != a.end() && *it == x) a.erase(it);
        }
        ver.push_back(a);
        lo.push_back(int(a.size()));
    } else {
        lo.push_back(opt == 1 ? s + 1 : opt == 2 ? max(0, s - 1) : s);
    }
}
void rand_op(int v, long long xlo, long long xhi) {
    int opt = int(rnd(1, 6));
    if (opt == 4 && lo[v] == 0) opt = 1;
    add(v, opt, opt == 4 ? int(rnd(1, lo[v])) : int(rnd(xlo, xhi)));
}
int cur() { return int(lo.size()) - 1; }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000000007ULL + 3);
    const int B = 1000000000;
    if (mode == "edge") {
        if (seed == 1) {
            add(0, 1, 9), add(1, 1, 3), add(1, 1, 10), add(2, 4, 2), add(3, 3, 9);
            add(3, 1, 2), add(6, 4, 1), add(6, 2, 9), add(8, 6, 3), add(4, 5, 8);
        } else if (seed == 2) {
            add(0, 3, 0), add(0, 5, -B), add(0, 6, B), add(0, 5, B), add(0, 6, -B), add(0, 2, 7), add(6, 3, 7);
        } else if (seed == 3) {
            add(0, 1, 4), add(1, 1, 8), add(2, 2, 5), add(3, 2, 9), add(4, 3, 8), add(4, 4, 2), add(4, 5, 8), add(4, 2, 4),
                add(8, 2, 4), add(9, 4, 1);
        } else if (seed == 4) {
            add(0, 1, 5), add(1, 1, 5), add(2, 1, 5), add(3, 1, 3), add(4, 1, 7), add(5, 2, 5);
            for (int v : {5, 6})
                for (int opt = 3; opt <= 6; ++opt) add(v, opt, opt == 4 ? 3 : 5);
            add(6, 2, 5), add(cur(), 2, 5), add(cur(), 3, 6), add(cur(), 5, 5), add(cur(), 6, 5);
        } else if (seed == 5) {
            add(0, 1, -B), add(1, 1, B), add(2, 5, -B), add(2, 6, B), add(2, 5, B), add(2, 6, -B), add(2, 3, B),
                add(2, 3, -B), add(2, 4, 2), add(2, 2, -B), add(10, 5, B), add(11, 6, B - 1);
        } else if (seed == 6) {
            for (int i = 0; i < 6; ++i) add(cur(), 1, 10 * (i % 3) + i);
            for (int k = 0; k < 6; ++k) add(int(rnd(1, cur())), k % 2 ? 2 : 1, 10 * (k % 3) + k);
            int m = cur();
            for (int v = 0; v <= m; ++v) {
                int opt = 3 + v % 4;
                if (opt == 4 && lo[v] == 0) opt = 3;
                add(v, opt, opt == 4 ? 1 : 12);
            }
        } else if (seed == 7) {
            for (int i = 0; i < 2000; ++i) add(cur(), 1, 42);
            add(cur(), 2, 42), add(cur(), 2, 41), add(cur(), 4, 1999), add(cur(), 3, 42), add(cur(), 3, 43),
                add(cur(), 5, 42), add(cur(), 6, 42), add(cur(), 6, 41), add(cur(), 5, 43);
        } else if (seed == 8 || seed == 9) {
            for (int i = 0; i < 2000; ++i) add(cur(), 1, seed == 8 ? i * 1000 - B : B - i * 1000);
            for (int k = 0; k < 200; ++k) rand_op(int(rnd(0, cur())), -B, B);
        } else {
            return 3;
        }
    } else if (mode == "max") {
        simulate = false;
        const int N = 500000;
        int shape = int(seed % 4);
        if (shape == 0) {
            for (int i = 1; i <= N; ++i) rand_op(int(rng() % i), -B, B);
        } else if (shape == 1) {
            for (int i = 1; i <= N; ++i) rand_op(int(rng() % i), -5, 5);
        } else if (shape == 2) {
            for (int i = 1; i <= N / 2; ++i) add(cur(), 1, -B + 4000 * i);
            while (cur() < N) rand_op(int(rnd(0, cur())), -B, B);
        } else {
            for (int i = 1; i <= N / 2; ++i) add(cur(), 1, int(rnd(-B, B)));
            while (cur() < N) rand_op(int(rnd(N / 4, cur())), -B, B);
        }
    } else {
        // small: 6 to 20 operations, keys mostly in [-3, 3] (duplicates), half of them on the newest versions
        int n = 6 + int(rng() % 15);
        long long r = rng() % 4 == 0 ? B : rng() % 2 ? 3 : 8;
        for (int i = 1; i <= n; ++i) rand_op(rng() % 2 ? int(rnd(max(0, i - 3), i - 1)) : int(rng() % i), -r, r);
    }
    printf("%d\n", int(lines.size()));
    for (auto& s : lines) printf("%s\n", s.c_str());
    return 0;
}
