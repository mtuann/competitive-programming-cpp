// Test generator for VN SPOJ CVP00001 (Ô ăn quan): 3 <= N <= 10000 cells, each with 1..10000 stones (positive),
// then start cells S (1 <= S <= N), one per line, then 0. The statement does not bound the number of starts.
// The author promises (in the problem comments) that the official tests never loop forever, so only starts
// whose game ends within a move cap are printed. Every game follows the rules in cvp00001.brute.cpp.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N in 3..8, 1..4 stones per cell, up to 6 starts (repeats allowed)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e4, 1..1e4 stones per cell, 1e4 start lines (shape by seed % 2: 1 = at most 20 distinct starts
//          repeated, 0 = every ending start found among 500 tries)
// Edge cases:
//   1. sample 1 of the statement, plus start 2 (the author's comment gives 1 for it)
//   2. sample 2 of the statement: the capture chain stops at a cell emptied by an earlier capture
//   3. a long game: 149 moves before it ends (board 3 4 3 1 4 1 3 4, start 4)
//   4. three captures in one chain (board 2 1 1 3 1 3, start 3)
//   5. N = 3 and more stones than cells: full laps, the picked cell receives stones again (2773 1 2)
//   6. every cell at the maximum 10000 on N = 5: 1097 moves of full laps
//   7. every start of one board, each asked twice (answers are cached; each query restarts the board)
//   8. one large cell on N = 6: 2455 moves, many with full laps (7294 2 3 3 2 3)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Plays the game from `start` with at most `cap` moves (laps added in bulk); false if it has not ended by then.
bool ends(const vector<long long> &init, int start, int cap) {
    int n = (int)init.size();
    vector<long long> b(init.begin(), init.end());
    auto next = [&](int p) { return p + 1 == n ? 0 : p + 1; };
    int pos = start - 1;
    for (int move = 0; move < cap; ++move) {
        long long stones = b[pos];
        b[pos] = 0;
        long long full = stones / n;
        int rem = (int)(stones % n), cur = pos;
        if (full)
            for (auto &x : b) x += full;
        for (int s = 0; s < rem; ++s) cur = next(cur), ++b[cur];
        int empty = next(cur);
        if (b[empty] > 0) { pos = empty; continue; }
        return true;
    }
    return false;
}

void print(const vector<long long> &b, const vector<int> &starts) {
    cout << b.size() << '\n';
    for (size_t i = 0; i < b.size(); ++i) cout << b[i] << (i + 1 < b.size() ? ' ' : '\n');
    for (int s : starts) cout << s << '\n';
    cout << 0 << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({2, 1, 1}, {1, 2}); return true;
        case 2: print({1, 1, 1, 1}, {1}); return true;
        case 3: print({3, 4, 3, 1, 4, 1, 3, 4}, {4}); return true;
        case 4: print({2, 1, 1, 3, 1, 3}, {3}); return true;
        case 5: print({2773, 1, 2}, {1}); return true;
        case 6: print({10000, 10000, 10000, 10000, 10000}, {1}); return true;
        case 7: {
            vector<long long> b = {2, 2, 1, 1, 4, 1, 1};
            vector<int> starts;
            for (int rep = 0; rep < 2; ++rep)
                for (int s = 1; s <= 7; ++s)
                    if (ends(b, s, 1000)) starts.push_back(s);
            print(b, starts);
            return true;
        }
        case 8: print({7294, 2, 3, 3, 2, 3}, {1}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> b;
    vector<int> starts;
    if (mode == "max") {
        const int n = 10000, lines = 10000;
        for (int i = 0; i < n; ++i) b.push_back(rnd(1, 10000));
        vector<int> pool;
        for (int tries = 0; (tries < 500 || pool.empty()) && (int)pool.size() < (seed % 2 ? 20 : 500); ++tries) {
            int s = (int)rnd(1, n);
            if (ends(b, s, 300)) pool.push_back(s);
        }
        for (int i = 0; i < lines; ++i) starts.push_back(pool[i % pool.size()]);
    } else {
        while (starts.empty()) {
            b.clear();
            int n = (int)rnd(3, 8);
            for (int i = 0; i < n; ++i) b.push_back(rnd(1, 4));
            int q = (int)rnd(1, 6);
            for (int i = 0; i < q * 4 && (int)starts.size() < q; ++i) {
                int s = (int)rnd(1, n);
                if (ends(b, s, 1000)) starts.push_back(s);
            }
        }
    }
    print(b, starts);
    return 0;
}
