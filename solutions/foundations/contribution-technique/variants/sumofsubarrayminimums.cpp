// LeetCode 907 Sum of Subarray Minimums, variant: one-pass DP on a monotonic stack.
// This file reads "n", then a_1 .. a_n (LeetCode gives the function sumSubarrayMins(arr)).
// f[i] = sum of min over the subarrays that END at i. With L[i] = nearest j < i with a[j] < a[i] (0 if none):
// the subarrays [l, i] with L[i] < l <= i have minimum a[i]; those with l <= L[i] have the same minimum as
// [l, L[i]]. So f[i] = f[L[i]] + a[i] * (i - L[i]), f[0] = 0, and the answer is f[1] + ... + f[n].
// One left-to-right pass, O(n) time and memory; no tie rule to get right (only L is needed).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/contribution-technique/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    const long long MOD = 1000000007;

    int n;
    cin >> n;
    vector<long long> a(n + 1), f(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> a[i];

    vector<int> st;  // indices with strictly increasing values
    long long answer = 0;
    for (int i = 1; i <= n; ++i) {
        while (!st.empty() && a[st.back()] >= a[i]) st.pop_back();
        int L = st.empty() ? 0 : st.back();
        f[i] = (f[L] + a[i] * (i - L)) % MOD;
        answer = (answer + f[i]) % MOD;
        st.push_back(i);
    }
    cout << answer << '\n';
    return 0;
}
