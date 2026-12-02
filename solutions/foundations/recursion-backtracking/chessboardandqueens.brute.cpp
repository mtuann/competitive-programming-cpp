// Brute force for CSES 1624 Chessboard and Queens: try all 8! = 40320 ways to give each row its own
// column (std::next_permutation), and keep those that avoid reserved squares and shared diagonals.
// No pruning, no shared state to undo, so it is easy to trust.
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <string>

using namespace std;

int main() {
    const int N = 8;
    string board[N];
    for (int r = 0; r < N; ++r) cin >> board[r];
    int col[N];
    for (int r = 0; r < N; ++r) col[r] = r;
    long long count = 0;
    do {
        bool ok = true;
        for (int r = 0; r < N && ok; ++r) {
            if (board[r][col[r]] == '*') ok = false;
            for (int s = 0; s < r && ok; ++s)
                if (abs(col[r] - col[s]) == r - s) ok = false;  // same diagonal
        }
        if (ok) ++count;
    } while (next_permutation(col, col + N));
    cout << count << '\n';
    return 0;
}
