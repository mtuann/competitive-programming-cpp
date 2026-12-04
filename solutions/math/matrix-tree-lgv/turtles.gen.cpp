// Generator for Codeforces 348D: ./gen <seed> [small|edge|max]
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

static const vector<string> edge_cases = {
    "4 5\n.....\n.###.\n.###.\n.....\n",  // 1: sample 1 (1)
    "2 3\n...\n...\n",                    // 2: sample 2 (1)
    "2 2\n..\n..\n",                      // 3: smallest board: right-down and down-right (1)
    "2 2\n.#\n..\n",                      // 4: (1, 2) blocked: 0
    "3 3\n...\n.#.\n...\n",               // 5: around a center block (1)
    "3 3\n...\n...\n...\n",               // 6: empty 3 x 3 (3)
    "3 3\n..#\n...\n#..\n",               // 7: corners blocked
    "2 6\n......\n......\n",              // 8: two rows: exactly one pair
    "5 2\n..\n..\n..\n..\n..\n",          // 9: two columns: exactly one pair
    "4 4\n....\n.#..\n..#.\n....\n",      // 10: blocks on the diagonal
    "4 4\n.#..\n....\n....\n..#.\n",      // 11: (1, 2) blocked: no pair at all (0)
    "5 5\n.....\n.....\n.....\n.....\n.....\n",  // 12: empty 5 x 5 (the det is a difference of two big products)
};

int main(int argc, char **argv) {
    unsigned seed = argc > 1 ? static_cast<unsigned>(atoi(argv[1])) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed * 1000003ULL + 348);
    auto rnd = [&](int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); };
    if (mode == "edge") {
        if (seed < 1 || seed > edge_cases.size()) return 3;
        fputs(edge_cases[seed - 1].c_str(), stdout);
        return 0;
    }
    int n, m, permille;
    if (mode == "max") {
        n = m = 3000;
        permille = seed % 3 == 0 ? 0 : (seed % 3 == 1 ? 20 : 150);  // empty board, sparse and dense obstacles
    } else {
        n = rnd(2, 5);
        m = rnd(2, 5);
        permille = rnd(0, 300);
    }
    printf("%d %d\n", n, m);
    string row(m, '.');
    for (int r = 0; r < n; ++r) {
        for (int c = 0; c < m; ++c) row[c] = rnd(0, 999) < permille ? '#' : '.';
        if (r == 0) row[0] = '.';
        if (r == n - 1) row[m - 1] = '.';
        printf("%s\n", row.c_str());
    }
    return 0;
}
