// Test generator for APIO 2017 "Land of the Rainbow Gold" (1 <= R, C <= 2e5, 0 <= M <= 1e5, 1 <= Q <= 1e5;
// the serpent never leaves the grid; queries have 1 <= ar <= br <= R, 1 <= ac <= bc <= C).
// Input in the official sample grader's format: "R C M Q", "sr sc", the moves (empty line if M = 0), queries.
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  R, C <= 7, M <= 14 random moves inside the grid (cells revisited often), Q <= 12 random rectangles
//          (every third query is the whole grid, where a hole is most likely)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    R = C = 2e5, M = 1e5, Q = 1e5; walk by seed % 4: 0 random walk from the center, 1 a spiral (long
//          snake, many regions), 2 back and forth on 3 cells (almost no river), 3 a straight line across;
//          queries: random rectangles, half of them around the river (holes) and some 1 x 1 or full grid
// Edge cases:
//   1. the official sample (answers 0 2 1 3)
//   2. 1 x 1 grid, M = 0: the only cell is river (0)
//   3. 3 x 3 grid, river only in the center: the whole grid has a hole (1); a corner block (1); the center (0)
//   4. river touching the rectangle's border: no hole (1), and the same river strictly inside a bigger grid (1)
//   5. a river ring around one land cell: the inner cell is its own region (2)
//   6. a full river column splits the grid (2), and rectangles on each side (1)
//   7. M = 0 and queries that miss the river cell (1) or contain it on the border (1)
//   8. moves that go back and forth over the same cells (duplicates)
//   9. one row grid: river cells cut it into pieces
//  10. the whole grid is river (0 for every query)
//  11. the 2 x 2 hole test: the river is a 2 x 2 block strictly inside (1), then 1 cell off the border (1)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Q4 {
    int ar, ac, br, bc;
};

void print(int R, int C, int sr, int sc, const string &S, const vector<Q4> &qs) {
    cout << R << ' ' << C << ' ' << S.size() << ' ' << qs.size() << '\n' << sr << ' ' << sc << '\n' << S << '\n';
    for (auto q : qs) cout << q.ar << ' ' << q.ac << ' ' << q.br << ' ' << q.bc << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print(6, 4, 3, 3, "NWESSWEWS", {{2, 3, 2, 3}, {3, 2, 4, 4}, {5, 3, 6, 4}, {1, 2, 5, 3}}); return true;
        case 2: print(1, 1, 1, 1, "", {{1, 1, 1, 1}}); return true;
        case 3: print(3, 3, 2, 2, "", {{1, 1, 3, 3}, {1, 1, 2, 2}, {2, 2, 2, 2}, {1, 1, 3, 2}}); return true;
        case 4: print(5, 5, 2, 2, "E", {{1, 1, 3, 3}, {1, 1, 5, 5}, {2, 1, 4, 4}, {1, 1, 3, 4}}); return true;
        case 5: print(5, 5, 2, 2, "EESSWWN", {{1, 1, 5, 5}, {2, 2, 4, 4}, {1, 1, 4, 4}}); return true;
        case 6: print(4, 5, 1, 3, "SSS", {{1, 1, 4, 5}, {1, 1, 4, 2}, {1, 4, 4, 5}, {2, 2, 3, 4}}); return true;
        case 7: print(4, 4, 2, 2, "", {{3, 3, 4, 4}, {2, 2, 4, 4}, {1, 1, 1, 4}}); return true;
        case 8: print(5, 5, 3, 3, "NSNSEWEWNS", {{1, 1, 5, 5}, {2, 2, 4, 4}, {3, 3, 3, 3}}); return true;
        case 9: print(1, 8, 1, 2, "EEWWWEEEEEE", {{1, 1, 1, 8}, {1, 1, 1, 1}, {1, 3, 1, 8}}); return true;
        case 10: print(2, 2, 1, 1, "ESW", {{1, 1, 2, 2}, {1, 2, 2, 2}, {2, 1, 2, 1}}); return true;
        case 11: print(6, 6, 3, 3, "ESW", {{1, 1, 6, 6}, {2, 2, 5, 5}, {3, 2, 5, 5}, {2, 2, 4, 5}}); return true;
    }
    return false;
}

string walk(int R, int C, int &sr, int &sc, int M, int kind) {
    string S;
    int r = sr, c = sc;
    auto ok = [&](char ch) {
        int nr = r + (ch == 'S') - (ch == 'N'), nc = c + (ch == 'E') - (ch == 'W');
        return 1 <= nr && nr <= R && 1 <= nc && nc <= C;
    };
    auto step = [&](char ch) {
        r += (ch == 'S') - (ch == 'N'), c += (ch == 'E') - (ch == 'W');
        S += ch;
    };
    if (kind == 0) {
        while ((int)S.size() < M) {
            char ch = "NSEW"[rng() % 4];
            if (ok(ch)) step(ch);
        }
    } else if (kind == 1) {  // square spiral, gaps of one land row/column between the turns
        int len = 2;
        const char dir[4] = {'E', 'S', 'W', 'N'};
        for (int t = 0; (int)S.size() < M; ++t, len += (t % 2 == 0) * 2)
            for (int i = 0; i < len && (int)S.size() < M; ++i) {
                if (!ok(dir[t % 4])) return S;
                step(dir[t % 4]);
            }
    } else if (kind == 2) {
        while ((int)S.size() < M) step(S.size() % 4 < 2 ? 'E' : 'W');
    } else {
        while ((int)S.size() < M && ok('E')) step('E');
    }
    return S;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool mx = mode == "max";
    int R = mx ? 200000 : rnd(1, 7), C = mx ? 200000 : rnd(1, 7);
    int kind = mx ? seed % 4 : 0;
    int sr = mx ? (kind == 3 ? R / 2 : R / 2) : rnd(1, R), sc = mx ? (kind == 3 ? 1 : C / 2) : rnd(1, C);
    int M = mx ? 100000 : rnd(0, 14);
    if (!mx && R * C == 1) M = 0;
    string S = walk(R, C, sr, sc, M, kind);
    // bounding box of the river, for queries around it
    int r = sr, c = sc, r0 = sr, r1 = sr, c0 = sc, c1 = sc;
    for (char ch : S) {
        r += (ch == 'S') - (ch == 'N'), c += (ch == 'E') - (ch == 'W');
        r0 = min(r0, r), r1 = max(r1, r), c0 = min(c0, c), c1 = max(c1, c);
    }
    int Q = mx ? 100000 : rnd(1, 12);
    vector<Q4> qs;
    for (int i = 0; i < Q; ++i) {
        Q4 q;
        if (i % 3 == 0 && !mx) q = {1, 1, R, C};
        else if (mx && i % 2 == 0) q = {(int)rnd(1, r0), (int)rnd(1, c0), (int)rnd(r1, R), (int)rnd(c1, C)};
        else if (mx && i % 50 == 1) q = {(int)rnd(1, R), (int)rnd(1, C), 0, 0}, q.br = q.ar, q.bc = q.ac;
        else if (mx && i % 50 == 3) q = {1, 1, R, C};
        else {
            int a = rnd(1, R), b = rnd(1, R), x = rnd(1, C), y = rnd(1, C);
            q = {min(a, b), min(x, y), max(a, b), max(x, y)};
        }
        qs.push_back(q);
    }
    print(R, C, sr, sc, S, qs);
    return 0;
}
