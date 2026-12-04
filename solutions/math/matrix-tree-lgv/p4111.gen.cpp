// Generator for Luogu P4111: ./gen <seed> [small|edge|max]  (always at least one room)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

static const vector<string> edge_cases = {
    "2 2\n..\n..\n",                // 1: sample 1 (4)
    "2 2\n*.\n.*\n",                // 2: sample 2, two rooms not adjacent (0)
    "1 1\n.\n",                     // 3: one room: one way (open nothing)
    "1 2\n*.\n",                    // 4: one pillar and one room: 1
    "1 9\n.........\n",             // 5: a corridor: exactly one tree
    "3 3\n...\n.*.\n...\n",         // 6: a ring of 8 rooms: 8 trees
    "3 4\n....\n....\n....\n",      // 7: full 3 x 4 grid (2415 trees)
    "2 3\n.*.\n...\n",              // 8: a U shape: a path, 1
    "3 3\n.*.\n***\n.*.\n",         // 9: four isolated rooms: 0
};

int main(int argc, char **argv) {
    unsigned seed = argc > 1 ? static_cast<unsigned>(atoi(argv[1])) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed * 998244353ULL + 4111);
    auto rnd = [&](int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); };
    if (mode == "edge") {
        if (seed < 1 || seed > edge_cases.size()) return 3;
        fputs(edge_cases[seed - 1].c_str(), stdout);
        return 0;
    }
    int n, m, permille;
    if (mode == "max") {
        n = m = 9;
        permille = seed % 3 == 1 ? 0 : (seed % 3 == 2 ? 100 : 250);  // no pillars, few, many
    } else {
        do n = rnd(1, 4), m = rnd(1, 4);
        while (n * m > 12);
        permille = rnd(0, 400);
    }
    vector<string> g(n, string(m, '.'));
    bool any = false;
    for (auto &row : g)
        for (char &ch : row) ch = rnd(0, 999) < permille ? '*' : '.', any |= ch == '.';
    if (!any) g[0][0] = '.';
    printf("%d %d\n", n, m);
    for (auto &row : g) printf("%s\n", row.c_str());
    return 0;
}
