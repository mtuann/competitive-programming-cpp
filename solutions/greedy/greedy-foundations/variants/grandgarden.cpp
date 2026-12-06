// AtCoder ABC116 C: Grand Garden (variant: simulate the waterings).
// N flowers start at height 0; one watering raises every flower in a chosen range [l, r] by 1.
// Minimum number of waterings to reach heights h_1..h_N. Limits: 1 <= N <= 100, 0 <= h_i <= 100.
// Idea: run the process backwards. While some flower is still above 0, take the leftmost one, l, extend r to the
// right while the flowers stay above 0, and lower the whole block [l, r] by 1: one watering. Each step removes
// exactly one unit from the rise at l (the block is maximal, so its ends meet a 0 or the border), so the count
// equals the sum of the rises, the lower bound of the main solution.
// Complexity: O(N * sum of h) <= 100 * 10^4 steps in the worst case, O(N) memory.
// Assumes: flowers 1-based as in the statement.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/greedy-foundations/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> h(n + 2, 0);  // h[0] = h[n + 1] = 0: borders
    for (int i = 1; i <= n; ++i) cin >> h[i];
    int waterings = 0;
    while (true) {
        int l = 1;
        while (l <= n && h[l] == 0) ++l;  // leftmost flower still above 0
        if (l > n) break;
        int r = l;
        while (h[r + 1] > 0) ++r;  // maximal block of positive heights starting at l
        for (int i = l; i <= r; ++i) --h[i];
        ++waterings;
    }
    cout << waterings << '\n';
    return 0;
}
