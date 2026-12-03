// Problem: Stair Game
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1099
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/game-theory/stairgame/
// Idea: staircase Nim. Stairs are numbered 1..n as in the input. Moving coins from an even stair 2j to 2j - 1
//       is removing them from a Nim heap; moving from an odd stair to an even one adds coins that the opponent
//       can move straight on down, so it changes nothing. The first player wins exactly when the xor of the
//       coins on the even stairs 2, 4, 6, .. is nonzero. O(n) per test.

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
        long long x = 0;
        for (int i = 1; i <= n; ++i) {
            long long p;
            cin >> p;
            if (i % 2 == 0) x ^= p;
        }
        cout << (x ? "first" : "second") << '\n';
    }
    return 0;
}
