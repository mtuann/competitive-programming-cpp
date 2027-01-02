// Stress test for direction-sweep.cpp. At every event the sweep is checked against the definition: the two points are
// neighbors, the order is sorted by cross(d, .), and it is the order of the direction just before d (ties by index).
// Block version: blocks are exactly the lines of each direction. Areas against O(n^3). Sets: tiny grids (many collinear
// triples and parallel pairs), a 7 x 7 grid, all points on one line, general position, coordinates up to 2^30 - 1.
#define main template_demo_main
#include "direction-sweep.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>
#include <set>

using i128 = __int128;

i128 wide_area2(const Pt &a, const Pt &b, const Pt &c) {
    i128 s = (i128)(b.x - a.x) * (c.y - a.y) - (i128)(b.y - a.y) * (c.x - a.x);
    return s < 0 ? -s : s;
}
i128 wide(const Pt &u, const Pt &v) { return (i128)u.x * v.y - (i128)u.y * v.x; }

void check(vector<Pt> p) {
    int n = p.size();
    // 1. the invariant, event by event
    set<pair<int, int>> seen;
    Pt prev{0, -1};
    direction_sweep(p, [&](const vector<int> &ord, int k) {
        assert(k >= 0 && k + 1 < n);
        int i = ord[k], j = ord[k + 1];
        assert(i < j && seen.insert({i, j}).second);
        Pt d = p[j] - p[i];
        assert(wide(prev, d) >= 0);
        prev = d;
        for (int t = 0; t + 1 < n; ++t) assert(wide(d, p[ord[t + 1]] - p[ord[t]]) >= 0);
        // points not on a common line of direction d are in their final relative order; pairs already visited are reversed
        for (int s = 0; s < n; ++s)
            for (int t = s + 1; t < n; ++t) {
                int u = min(ord[s], ord[t]), v = max(ord[s], ord[t]);
                assert((ord[s] > ord[t]) == (seen.count({u, v}) > 0 && !(u == i && v == j)));
            }
        return false;
    });
    assert((int)seen.size() == n * (n - 1) / 2);

    // 2. blocks: one call per direction, blocks = lines with that direction
    map<pair<ll, ll>, int> dirs;
    auto reduce = [](Pt d) {
        ll g = std::gcd(d.x < 0 ? -d.x : d.x, d.y < 0 ? -d.y : d.y);
        return make_pair(d.x / g, d.y / g);
    };
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) ++dirs[reduce(p[j] - p[i])];
    size_t calls = 0;
    vector<int> final_order;
    direction_sweep_blocks(p, [&](const vector<int> &ord, const vector<pair<int, int>> &blocks) {
        ++calls;
        assert(!blocks.empty());
        Pt d = p[ord[blocks[0].second]] - p[ord[blocks[0].first]];
        int pairs = 0;
        set<int> used;
        for (auto [l, r] : blocks) {
            assert(l < r);
            for (int t = l; t <= r; ++t) assert(used.insert(t).second && wide(d, p[ord[t]] - p[ord[l]]) == 0);
            for (int t = l; t < r; ++t) assert(ord[t] < ord[t + 1]);
            if (l > 0) assert(wide(d, p[ord[l]] - p[ord[l - 1]]) > 0);
            if (r + 1 < n) assert(wide(d, p[ord[r + 1]] - p[ord[r]]) > 0);
            pairs += (r - l + 1) * (r - l) / 2;
        }
        assert(pairs == dirs[reduce(d)]);
        final_order = ord;
        for (auto [l, r] : blocks) reverse(final_order.begin() + l, final_order.begin() + r + 1);
    });
    assert(calls == dirs.size());
    for (int i = 0; i < (int)final_order.size(); ++i) assert(final_order[i] == n - 1 - i);

    // 3. areas
    i128 lo = -1, hi = 0;
    set<ll> all;
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                i128 s = wide_area2(p[a], p[b], p[c]);
                if (lo < 0 || s < lo) lo = s;
                hi = max(hi, s);
                all.insert((ll)s);
            }
    assert(smallest_area2(p) == (ll)lo);
    assert(largest_area2(p) == (ll)hi);
    // one side is enough: every triangle has a base pair with the third point on its left
    ll left_hi = 0, left_lo = -1;
    direction_sweep(p, [&](const vector<int> &ord, int k) {
        Pt a = p[ord[k]], d = p[ord[k + 1]] - a;
        left_hi = max(left_hi, cross(d, p[ord.back()] - a));
        if (k + 2 < n) {
            ll v = cross(d, p[ord[k + 2]] - a);
            if (left_lo < 0 || v < left_lo) left_lo = v;
        }
        return false;
    });
    assert(left_hi == (ll)hi && left_lo == (ll)lo);

    vector<ll> targets;
    for (ll s : all)
        for (ll t : {s - 1, s, s + 1})
            if (t >= 1 && targets.size() < 60) targets.push_back(t);
    targets.push_back((ll)hi + 1);
    if (hi > 0) targets.push_back((ll)hi);
    for (ll t : targets) {
        array<int, 3> tri{};
        bool got = triangle_with_area2(p, t, tri);
        assert(got == (all.count(t) > 0));
        if (got) assert(wide_area2(p[tri[0]], p[tri[1]], p[tri[2]]) == t);
    }
}

int main() {
    mt19937_64 rng(1019);
    auto rnd = [&](ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); };
    check({{0, 6}, {2, 1}, {3, 3}, {4, 6}, {6, 3}});
    check({{5, 5}});
    check({{5, 5}, {5, 4}});
    for (int t = 0; t < 2500; ++t) {
        int n = rnd(2, 9);
        ll r = t % 4 == 0 ? 1 : t % 4 == 1 ? 3 : t % 4 == 2 ? 12 : (1LL << 30) - 1;
        set<pair<ll, ll>> s;
        n = min<ll>(n, (2 * r + 1) * (2 * r + 1));
        while ((int)s.size() < n) s.insert({rnd(-r, r), rnd(-r, r)});
        vector<Pt> p;
        for (auto [x, y] : s) p.push_back({x, y});
        shuffle(p.begin(), p.end(), rng);
        check(p);
    }
    const ll B = (1LL << 30) - 1;
    check({{-B, -B}, {B, -B}, {-B, B}, {B, B}, {0, 0}, {1, 0}, {B, B - 1}, {-B, 1 - B}});  // |cross| reaches 8 B^2
    vector<Pt> grid, line, column, parabola;
    for (int x = 0; x < 7; ++x)
        for (int y = 0; y < 7; ++y) grid.push_back({x, y});
    for (int i = 0; i < 12; ++i) line.push_back({3 * i - 7, 5 - 2 * i}), column.push_back({4, 7 * i % 12});
    for (int i = -6; i <= 6; ++i) parabola.push_back({i, i * i});
    check(grid), check(line), check(column), check(parabola);
    cout << "direction-sweep: all tests passed\n";
    return 0;
}
