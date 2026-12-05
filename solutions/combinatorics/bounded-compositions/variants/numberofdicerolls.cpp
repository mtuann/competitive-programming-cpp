// Problem: 1155 - Number of Dice Rolls With Target Sum
// Judge: LeetCode (function signature numRollsToTarget(n, k, target); this file reads "n k target" from stdin)
// Source URL: https://leetcode.com/problems/number-of-dice-rolls-with-target-sum/
// Topic: bounded compositions (uniform bounds 1 <= x_i <= k), second route
// Idea: dice-by-dice DP. ways[s] = number of rolls of the dice so far with sum s; adding one die with faces 1..k
//       makes the new ways[s] the window sum old ways[s - k .. s - 1], read from prefix sums in O(1).
// Complexity: O(n * target) time, O(target) memory.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/bounded-compositions/numberofdicerolls/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

int main() {
    int n, k, target;
    cin >> n >> k >> target;
    vector<long long> ways(target + 1, 0), pre(target + 2, 0);
    ways[0] = 1;                                         // no die thrown yet: only the sum 0
    for (int die = 0; die < n; ++die) {
        for (int s = 0; s <= target; ++s) pre[s + 1] = (pre[s] + ways[s]) % MOD;   // pre[s] = ways[0..s-1]
        for (int s = 0; s <= target; ++s) {
            int a = max(s - k, 0), b = s - 1;            // this die shows f in 1..k, the others sum to s - f
            ways[s] = b < a ? 0 : (pre[b + 1] - pre[a] + MOD) % MOD;
        }
    }
    cout << ways[target] << '\n';
    return 0;
}
