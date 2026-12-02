// CSES 1094 Increasing Array: n numbers; one move adds 1 to one element. Minimum moves so that
// the array becomes nondecreasing (x_1 <= x_2 <= ... <= x_n).
// Idea: scan left to right and keep need = max(x_1..x_i), the smallest value position i can have in
// ANY valid repaired array. Raising x_i to need is forced, raising it further only wastes moves.
// Invariant after reading x_1..x_i: need = max(x_1..x_i) and moves = sum over j <= i of (need_j - x_j).
// Complexity: O(n) time, O(1) memory. The answer reaches about 2e5 * 1e9 = 2e14, so use long long.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/reasoning/
#include <algorithm>
#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;

    long long need = 0;   // repaired value of the last processed position = max of the prefix
    long long moves = 0;  // minimum number of moves to repair the processed prefix

    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        if (i == 0) need = x;   // the first element never needs a move
        need = max(need, x);    // smallest legal value for position i
        moves += need - x;      // forced cost: 0 when x is already large enough
    }

    cout << moves << '\n';
    return 0;
}
