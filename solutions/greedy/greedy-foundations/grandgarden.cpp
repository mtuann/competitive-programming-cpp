// AtCoder ABC116 C: Grand Garden.
// N flowers start at height 0; one watering raises every flower in a chosen range [l, r] by 1.
// Minimum number of waterings to reach heights h_1..h_N. Limits: 1 <= N <= 100, 0 <= h_i <= 100.
// Bound then construct: with h_0 = 0, every rise h_i - h_{i-1} > 0 needs that many ranges starting
// exactly at flower i, so the answer is at least the sum of the rises; opening that many ranges at each
// rise and closing ranges at each drop reaches the heights with exactly that many.
// Complexity: O(N) time, O(N) memory.
// Assumes: flowers 1-based as in the statement, h[0] = 0.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/greedy-foundations/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> h(n + 1, 0);  // h[0] = 0: the ground before flower 1
    for (int i = 1; i <= n; ++i) cin >> h[i];
    int waterings = 0;
    for (int i = 1; i <= n; ++i)
        if (h[i] > h[i - 1]) waterings += h[i] - h[i - 1];  // each unit of rise opens one range
    cout << waterings << '\n';
    return 0;
}
