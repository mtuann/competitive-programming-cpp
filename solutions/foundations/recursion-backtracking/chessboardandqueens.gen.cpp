// Test generator for CSES 1624 Chessboard and Queens (always an 8 x 8 board; '*' = reserved).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints 8 lines of 8 characters.
//   small  a random board whose density of reserved squares is 0%, 5%, 10%, 20%, 35% or 60%
//          (empty boards answer 92, dense boards often 0)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    the size is fixed, so "max" means the largest search: seed % 2 == 0 the empty board,
//          otherwise a board with about 3% reserved squares
// Edge cases:
//   1. the empty board (the largest tree, answer 92)
//   2. the fully reserved board (answer 0)
//   3. one row fully reserved (answer 0)
//   4. one column fully reserved (answer 0)
//   5. the CSES sample (answer 65)
//   6. everything reserved except the squares of one solution (answer 1)
//   7. both long diagonals reserved
//   8. only the corner square (0, 0) reserved
//   9. a checkerboard: every square with r + c even reserved
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<string> &b) {
    for (auto &row : b) cout << row << '\n';
}

bool edge(int c) {
    vector<string> b(8, string(8, '.'));
    switch (c) {
        case 1: break;
        case 2: b.assign(8, string(8, '*')); break;
        case 3: b[5] = string(8, '*'); break;
        case 4: for (auto &row : b) row[2] = '*'; break;
        case 5: b[2][2] = b[5][5] = b[5][6] = b[6][3] = '*'; break;
        case 6: {
            const int col[8] = {0, 4, 7, 5, 2, 6, 1, 3};  // one of the 92 solutions
            b.assign(8, string(8, '*'));
            for (int r = 0; r < 8; ++r) b[r][col[r]] = '.';
            break;
        }
        case 7: for (int r = 0; r < 8; ++r) b[r][r] = b[r][7 - r] = '*'; break;
        case 8: b[0][0] = '*'; break;
        case 9:
            for (int r = 0; r < 8; ++r)
                for (int c2 = 0; c2 < 8; ++c2)
                    if ((r + c2) % 2 == 0) b[r][c2] = '*';
            break;
        default: return false;
    }
    print(b);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const int density_percent[] = {0, 5, 10, 20, 35, 60};
    int d = mode == "max" ? (seed % 2 == 0 ? 0 : 3) : density_percent[rnd(0, 5)];
    vector<string> b(8, string(8, '.'));
    for (auto &row : b)
        for (auto &ch : row)
            if (rnd(0, 99) < d) ch = '*';
    print(b);
    return 0;
}
