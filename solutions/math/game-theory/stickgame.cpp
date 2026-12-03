// Problem: Stick Game
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1729
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/game-theory/stickgame/
// Idea: one heap, so one bit per heap size is enough (no Grundy values): win[0] = false (the player to move has
//       lost, the last stick is gone), and win[x] = true when some allowed move p <= x leads to a losing
//       win[x - p] == false. Table indexed by the heap size 0..n; O(n k) time, O(n) memory.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    vector<int> p(k);
    for (int& x : p) cin >> x;

    vector<char> win(n + 1, 0);  // win[0] = 0: no stick left, the previous player took the last one
    string out(n, 'L');
    for (int x = 1; x <= n; ++x) {
        for (int s : p) {
            if (s <= x && !win[x - s]) {
                win[x] = 1;
                break;
            }
        }
        out[x - 1] = win[x] ? 'W' : 'L';
    }
    cout << out << '\n';
    return 0;
}
