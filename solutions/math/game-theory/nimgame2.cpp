// Problem: Nim Game II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1098
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/game-theory/nimgame2/
// Idea: a move removes 1, 2 or 3 sticks from one heap, so the Grundy value of a heap of x sticks is x mod 4
//       (the moves reach the three other residues, never x mod 4 itself). The heaps are a sum of games:
//       the first player wins exactly when the xor of x_i mod 4 is nonzero. O(n) per test.

#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        int x = 0;
        for (int i = 0; i < n; ++i) {
            long long h;
            cin >> h;
            x ^= (int)(h % 4);
        }
        cout << (x ? "first" : "second") << '\n';
    }
    return 0;
}
