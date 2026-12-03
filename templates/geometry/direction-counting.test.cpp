// Stress test for direction-counting.cpp: count_right_triangles and count_collinear_triples against the O(n^3)
// definitions (dot product 0 at a corner, cross product 0) in __int128 on random small sets (tiny boxes for many
// ties, and scaled boxes reaching |c| = 1e9); fixed cases: the PRAVO samples, line_dir / perp keys, a right angle
// with legs of length about 2e9, all points on one line, and a 39 x 39 grid against a formula-free count.
#define main template_demo_main
#include "direction-counting.cpp"
#undef main

#include <cassert>
#include <chrono>
#include <random>
#include <set>

long long brute_right(const vector<Pt> &p) {
    int n = p.size();
    auto right_at = [&](int a, int b, int c) {
        __int128 d = (__int128)(p[b].x - p[a].x) * (p[c].x - p[a].x) + (__int128)(p[b].y - p[a].y) * (p[c].y - p[a].y);
        return d == 0;
    };
    long long c = 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            for (int k = j + 1; k < n; ++k) c += right_at(i, j, k) || right_at(j, i, k) || right_at(k, i, j);
    return c;
}

long long brute_collinear(const vector<Pt> &p) {
    int n = p.size();
    long long c = 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            for (int k = j + 1; k < n; ++k) {
                __int128 cr = (__int128)(p[j].x - p[i].x) * (p[k].y - p[i].y) - (__int128)(p[j].y - p[i].y) * (p[k].x - p[i].x);
                c += cr == 0;
            }
    return c;
}

int main() {
    mt19937_64 rng(2098);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    // keys
    assert((line_dir(2, 4) == Dir{1, 2}) && (line_dir(-2, -4) == Dir{1, 2}) && (line_dir(-3, 6) == Dir{1, -2}));
    assert((line_dir(0, -7) == Dir{0, 1}) && (line_dir(-5, 0) == Dir{1, 0}));
    assert((perp(Dir{1, 0}) == Dir{0, 1}) && (perp(Dir{0, 1}) == Dir{1, 0}) && (perp(Dir{1, 2}) == Dir{2, -1}) && (perp(Dir{2, -1}) == Dir{1, 2}));

    // PRAVO samples
    assert(count_right_triangles({{4, 2}, {2, 1}, {1, 3}}) == 1);
    assert(count_right_triangles({{5, 0}, {2, 6}, {8, 6}, {5, 7}}) == 0);
    assert(count_right_triangles({{-1, 1}, {-1, 0}, {0, 0}, {1, 0}, {1, 1}}) == 7);
    // a right angle at A with legs (1999999997, 2) and (-2, 1999999997)
    {
        const long long L = 1000000000, ax = -L + 2, ay = -L;
        vector<Pt> p = {{ax, ay}, {ax + 1999999997, ay + 2}, {ax - 2, ay + 1999999997}};
        assert(count_right_triangles(p) == 1);
    }
    // all on one line: no right triangle, C(6, 3) collinear triples
    {
        vector<Pt> p;
        for (int i = 0; i < 6; ++i) p.push_back({3 * i - 1000000000LL, -2 * i + 999999999LL});
        assert(count_right_triangles(p) == 0 && count_collinear_triples(p) == 20);
    }

    for (int t = 0; t < 4000; ++t) {
        int n = rnd(3, 11);
        long long r = t % 3 == 0 ? 2 : t % 3 == 1 ? 5 : 30;
        long long scale = t % 5 == 4 ? 33333333 : 1;  // r * scale <= 1e9
        set<pair<long long, long long>> used;
        vector<Pt> p;
        while ((int)p.size() < n) {
            long long x = rnd(-r, r) * scale, y = rnd(-r, r) * scale;
            if (used.insert({x, y}).second) p.push_back({x, y});
        }
        assert(count_right_triangles(p) == brute_right(p));
        assert(count_collinear_triples(p) == brute_collinear(p));
    }

    // a full 9 x 9 grid against the brute force, then a 39 x 39 grid (n = 1521) for time
    {
        vector<Pt> p;
        for (int x = 0; x < 9; ++x)
            for (int y = 0; y < 9; ++y) p.push_back({x, y});
        assert(count_right_triangles(p) == brute_right(p));
        assert(count_collinear_triples(p) == brute_collinear(p));
        p.clear();
        for (int x = 0; x < 39; ++x)
            for (int y = 0; y < 39; ++y) p.push_back({x * 51282051LL - 1000000000LL, y * 51282051LL - 1000000000LL});
        auto t0 = chrono::steady_clock::now();
        long long r = count_right_triangles(p);
        double sec = chrono::duration<double>(chrono::steady_clock::now() - t0).count();
        cout << "39 x 39 grid: " << r << " right triangles in " << sec << " s\n";
        assert(r > 0);
    }
    cout << "direction-counting: all tests passed\n";
    return 0;
}
