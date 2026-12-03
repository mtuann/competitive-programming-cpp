// Test generator for VNOJ VMCOINS (1 <= N <= 30, |coordinates| <= 10^9).
// Input: N, N start cells, a blank line, N target cells.
//
// Every non-edge test respects the statement's promise exactly. Choose a core S' of N - 2 cells and
// play a random walk of legal moves from "S' plus two spare coins held off the board" (a spare coin
// may be put on any empty cell with >= 2 neighbours). The final position is the target. The two
// spare coins are then put on ANY two distinct empty cells to form the start: by the relabelling
// argument in the note, S' plus two coins anywhere can still reach the target, which is exactly
// the promise. Conversely every instance meeting the promise has this form.
// The target is NOT translated: the VNOJ checker accepts only the target itself (a translate gets
// Wrong Answer), and its tests are all reachable exactly, so the kit is built the same way.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N = 4..6 (brute force size): core shape by (seed + attempt) % 4 (random polyomino, cells scattered in
//          a small box, a diagonal, a 2-row strip), 0..20 walk moves, spares near or far away
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 30 near |coordinate| 10^9; core shape by (seed + attempt) % 6 (polyomino, 2 x 14 strip,
//          staircase, diagonal = a tight spanning set, scattered in a 10 x 10 box, two separate
//          clusters), 60..300 walk moves; every 7th seed instead drifts: a scattered core, 300..3000
//          moves, most of them pushing coins one way, so the target is a dense blob far from a
//          sparse start (the shape of VNOJ test 16, which needs scaffolding before any progress)
// Edge cases:
//   1. the statement sample
//   2. N = 1 (no move possible, target = start; outside the promise)
//   3. target identical to the start (answer may be 0 moves)
//   4. N = 4, the smallest promise case: diagonal pair core, target the 2 x 2 square it spans
//   5. spares far away (about 10^9 apart) on a 4-coin diagonal core, long walk
//   6. N = 7, core a 5-cell diagonal (the fewest coins that span its square), 3-move walk
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;
typedef long long ll;
typedef pair<ll, ll> P;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
const int DX[4] = {1, -1, 0, 0}, DY[4] = {0, 0, 1, -1};

int neighbours(const set<P> &occ, P c) {
    int k = 0;
    for (int d = 0; d < 4; ++d) k += occ.count({c.first + DX[d], c.second + DY[d]});
    return k;
}

// Random walk from core + `spare` coins off the board. Each step picks a uniformly random legal move
// (a spare coin onto a cell with >= 2 neighbours, or a board coin to an empty cell with >= 2
// neighbours after it has left). After `steps` steps only spare placements are allowed until both are
// on the board. Returns an empty set when a spare can never be placed.
// drift != (0, 0): with probability 85% a step picks among the sixth of the moves that push a coin
// furthest along drift.
set<P> walk(set<P> cur, int spare, int steps, P drift = {0, 0}) {
    for (int s = 0; spare > 0 || s < steps; ++s) {
        set<P> cells;
        for (P p : cur)
            for (int d = 0; d < 4; ++d) {
                P c{p.first + DX[d], p.second + DY[d]};
                if (!cur.count(c)) cells.insert(c);
            }
        vector<pair<P, P>> moves;  // source (or the spare marker) -> destination
        const P SPARE{LLONG_MIN, LLONG_MIN};
        for (P c : cells) {
            int k = neighbours(cur, c);
            if (k < 2) continue;
            if (spare > 0) moves.push_back({SPARE, c});
            if (s >= steps) continue;
            for (P x : cur) {
                bool adj = abs(x.first - c.first) + abs(x.second - c.second) == 1;
                if (k - adj >= 2) moves.push_back({x, c});
            }
        }
        if (moves.empty()) return spare > 0 ? set<P>() : cur;
        size_t lo = 0;
        if (drift != P{0, 0} && rnd(0, 99) < 85) {
            auto gain = [&](const pair<P, P> &m) {
                if (m.first == SPARE) return 0LL;
                return (m.second.first - m.first.first) * drift.first + (m.second.second - m.first.second) * drift.second;
            };
            stable_sort(moves.begin(), moves.end(), [&](auto &x, auto &y) { return gain(x) < gain(y); });
            lo = moves.size() - max<size_t>(1, moves.size() / 6);
        }
        auto [from, to] = moves[rnd(lo, moves.size() - 1)];
        if (from == SPARE) --spare;
        else cur.erase(from);
        cur.insert(to);
    }
    return cur;
}

void print(const vector<P> &s, const vector<P> &t) {
    cout << s.size() << '\n';
    for (P p : s) cout << p.first << ' ' << p.second << '\n';
    cout << '\n';
    for (P p : t) cout << p.first << ' ' << p.second << '\n';
}

// core -> (start, target): walk, place the spares at random empty cells (near or far), shuffle.
bool emit(const vector<P> &core, int steps, bool far, P drift = {0, 0}) {
    set<P> c(core.begin(), core.end());
    set<P> target = walk(c, 2, steps, drift);
    if (target.empty()) return false;
    ll x0 = core[0].first, y0 = core[0].second;
    while (c.size() < core.size() + 2) {
        P p = far ? P{max(-1000000000LL, min(1000000000LL, x0 + rnd(-400000000, 400000000))),
                      max(-1000000000LL, min(1000000000LL, y0 + rnd(-400000000, 400000000)))}
                  : P{x0 + rnd(-3, 8), y0 + rnd(-3, 8)};
        c.insert(p);
    }
    vector<P> s(c.begin(), c.end()), t(target.begin(), target.end());
    shuffle(s.begin(), s.end(), rng);
    shuffle(t.begin(), t.end(), rng);
    print(s, t);
    return true;
}

vector<P> polyomino(int k, ll x0, ll y0) {
    vector<P> cells{{x0, y0}};
    set<P> occ(cells.begin(), cells.end());
    while ((int)cells.size() < k) {
        P p = cells[rnd(0, cells.size() - 1)];
        int d = rnd(0, 3);
        P c{p.first + DX[d], p.second + DY[d]};
        if (!occ.count(c)) cells.push_back(c), occ.insert(c);
    }
    return cells;
}

vector<P> make_core(int shape, int k, ll x0, ll y0, int box) {
    vector<P> core;
    set<P> occ;
    switch (shape) {
        case 0: return polyomino(k, x0, y0);
        case 1:  // scattered in a box
            while ((int)core.size() < k) {
                P p{x0 + rnd(0, box - 1), y0 + rnd(0, box - 1)};
                if (occ.insert(p).second) core.push_back(p);
            }
            return core;
        case 2:  // diagonal: spans a k x k square with the fewest coins
            for (int i = 0; i < k; ++i) core.push_back({x0 + i, y0 + i});
            return core;
        case 3:  // 2-row strip
            for (int i = 0; (int)core.size() < k; ++i) {
                core.push_back({x0 + i, y0});
                if ((int)core.size() < k) core.push_back({x0 + i, y0 + 1});
            }
            return core;
        case 4:  // staircase
            for (int i = 0; (int)core.size() < k; ++i) {
                core.push_back({x0 + i, y0 + i});
                if ((int)core.size() < k) core.push_back({x0 + i + 1, y0 + i});
            }
            return core;
        default: {  // two clusters far apart (closure = two rectangles)
            vector<P> a = polyomino(k / 2, x0, y0), b = polyomino(k - k / 2, x0 + 40, y0 + 7);
            a.insert(a.end(), b.begin(), b.end());
            return a;
        }
    }
}

bool edge(int k) {
    switch (k) {
        case 1: print({{1, 1}, {1, 2}, {2, 2}, {2, 3}, {3, 2}}, {{1, 2}, {1, 3}, {2, 1}, {2, 2}, {2, 3}}); return true;
        case 2: print({{-1000000000, 1000000000}}, {{-1000000000, 1000000000}}); return true;
        case 3: print({{0, 0}, {1, 0}, {0, 1}, {2, 1}, {5, 5}}, {{2, 1}, {0, 0}, {1, 0}, {5, 5}, {0, 1}}); return true;
        case 4: print({{0, 0}, {1, 1}, {7, -3}, {-2, 9}}, {{0, 0}, {0, 1}, {1, 0}, {1, 1}}); return true;
        case 5: {
            rng.seed(5);
            vector<P> core;
            for (int i = 0; i < 4; ++i) core.push_back({i, i});  // N = 6: the exact-target BFS brute force stays fast
            while (!emit(core, 40, true)) {}
            return true;
        }
        case 6: {
            rng.seed(6);
            vector<P> core;
            for (int i = 0; i < 5; ++i) core.push_back({-999999990 + i, 999999960 + i});
            while (!emit(core, 3, false)) {}
            return true;
        }
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const ll B = 999999000;
    for (int attempt = 0;; ++attempt) {  // retry until the spares can be placed (deterministic per seed)
        if (mode == "max" && seed % 7 == 0) {  // drift: dense target far from a sparse start
            const P dirs[4] = {{1, 1}, {1, 0}, {1, -1}, {0, 1}};
            vector<P> core = make_core(5, 28, rnd(-B, B), rnd(-B, B), 10);
            if (emit(core, rnd(300, 3000), rnd(0, 3) == 0, dirs[rnd(0, 3)])) return 0;
        } else if (mode == "max") {
            vector<P> core = make_core((seed + attempt) % 6, 28, rnd(-B, B), rnd(-B, B), 10);
            if (emit(core, rnd(60, 300), rnd(0, 3) == 0)) return 0;
        } else {
            int n = rnd(4, 6);
            bool big = seed % 2;
            ll x0 = big ? rnd(-B, B) : rnd(-5, 5), y0 = big ? rnd(-B, B) : rnd(-5, 5);
            vector<P> core = make_core((seed + attempt) % 4, n - 2, x0, y0, rnd(2, 4));
            if (emit(core, rnd(0, 20), rnd(0, 3) == 0)) return 0;
        }
    }
}
