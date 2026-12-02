// CSES 1624 Chessboard and Queens: count the ways to place 8 non-attacking queens on an 8 x 8 board
// where reserved squares ('*') cannot hold a queen (they do not block attacks).
// Idea: every row holds exactly one queen, so place them row by row. State = (row r, which columns
// and diagonals are taken). A square (r, c) lies on the diagonal r + c and on the anti-diagonal
// r - c + 7, so three boolean arrays answer "is it attacked?" in O(1). Apply, recurse, undo.
// Complexity: at most 8^8 leaves in theory; the pruned tree has 2057 nodes on an empty board.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/recursion-backtracking/
#include <iostream>
#include <string>

using namespace std;

const int N = 8;
string board[N];
bool col_used[N], diag_used[2 * N - 1], anti_used[2 * N - 1];

// Number of ways to finish the placement when rows 0..r-1 already hold one queen each.
long long place(int r) {
    if (r == N) return 1;  // all 8 queens placed: one complete, legal arrangement
    long long ways = 0;
    for (int c = 0; c < N; ++c) {
        if (board[r][c] == '*') continue;                                          // reserved
        if (col_used[c] || diag_used[r + c] || anti_used[r - c + N - 1]) continue;  // attacked
        col_used[c] = diag_used[r + c] = anti_used[r - c + N - 1] = true;           // apply
        ways += place(r + 1);                                                      // recurse
        col_used[c] = diag_used[r + c] = anti_used[r - c + N - 1] = false;          // undo
    }
    return ways;
}

int main() {
    for (int r = 0; r < N; ++r) cin >> board[r];
    cout << place(0) << '\n';
    return 0;
}
