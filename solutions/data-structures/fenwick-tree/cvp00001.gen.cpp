// Test generator for VN SPOJ CVP00001 (Ô ăn quan). The statement page could not be reached, so the limits
// below are guesses; every game follows the rules in cvp00001.brute.cpp.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, the n stone counts, then start cells, then 0.
// Only starts whose game ends within a move cap are printed (the statement promises the game ends).
//   small  n in 2..8, 0..4 stones per cell, up to 6 starts (repeats allowed)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, 0..5 stones per cell, 2000 starts (shape by seed % 2: 1 = 20 distinct starts repeated)
// Edge cases:
//   1. a capture chain of two that wraps past cell n back to cell 1 (board 2 0 3 0 1, start 1)
//   2. the start cell is empty: nothing is sown, and the capture target is empty too
//   3. sowing continues once, then the capture target is empty: the game stops with 0 captured
//   4. more stones than cells: full laps, the picked cell receives stones again (board 7 0 1 0)
//   5. three captures in one chain (board 1 1 0 2 0 1)
//   6. a long game: 69 moves before it ends (board 4 4 2 4 2 4 0, start 5)
//   7. every start of one board, each asked twice (answers are cached; each query restarts the board)
//   8. one cell with 1000003 stones on 7 cells: every move sows full laps, 225 moves (large counts)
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
        case 1: print({2, 0, 3, 0, 1}, {1}); return true;
        case 2: print({3, 0, 0, 0, 5}, {2}); return true;
        case 3: print({1, 0, 2, 0, 3, 0}, {1}); return true;
        case 4: print({7, 0, 1, 0}, {1}); return true;
        case 5: print({1, 1, 0, 2, 0, 1}, {1}); return true;
        case 6: print({4, 4, 2, 4, 2, 4, 0}, {5}); return true;
        case 7: {
            vector<long long> b = {2, 2, 0, 0, 4, 0, 1};
            vector<int> starts;
            for (int rep = 0; rep < 2; ++rep)
                for (int s = 1; s <= 7; ++s)
                    if (ends(b, s, 1000)) starts.push_back(s);
            print(b, starts);
            return true;
        }
        case 8: print({1000003, 0, 0, 0, 0, 0, 0}, {1}); return true;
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
        const int n = 100000;
        for (int i = 0; i < n; ++i) b.push_back(rnd(0, 5));
        vector<int> pool;
        while ((int)pool.size() < (seed % 2 ? 20 : 2000)) {
            int s = (int)rnd(1, n);
            if (ends(b, s, 200)) pool.push_back(s);
        }
        for (int i = 0; i < 2000; ++i) starts.push_back(pool[i % pool.size()]);
    } else {
        while (starts.empty()) {
            b.clear();
            int n = (int)rnd(2, 8);
            for (int i = 0; i < n; ++i) b.push_back(rnd(0, 4));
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
