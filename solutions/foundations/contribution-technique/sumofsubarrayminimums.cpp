// LeetCode 907 Sum of Subarray Minimums: the sum of min(b) over every contiguous subarray b of arr,
// modulo 1e9+7. LeetCode gives the function sumSubarrayMins(arr); this file reads "n", then a_1 .. a_n.
// Limits: 1 <= n <= 3e4, 1 <= a_i <= 3e4.
// Idea (contribution technique): instead of summing over the n(n+1)/2 subarrays, sum over the elements.
// Every subarray has exactly one owner, its RIGHTMOST minimum; a[i] owns [l, r] exactly when
// L[i] < l <= i <= r < R[i], where L[i] = nearest j < i with a[j] < a[i] (strictly smaller, 0 if none) and
// R[i] = nearest j > i with a[j] <= a[i] (smaller or equal, n + 1 if none). So
//     answer = sum over i of a[i] * (i - L[i]) * (R[i] - i).
// Two monotonic-stack passes give L and R. Complexity: O(n) time, O(n) memory.
// Assumes: a[1..n] (1-based) with sentinels 0 and n + 1.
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
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];

    vector<int> L(n + 1), R(n + 1), st;
    for (int i = 1; i <= n; ++i) {  // L[i]: nearest strictly smaller on the left
        while (!st.empty() && a[st.back()] >= a[i]) st.pop_back();
        L[i] = st.empty() ? 0 : st.back();
        st.push_back(i);
    }
    st.clear();
    for (int i = n; i >= 1; --i) {  // R[i]: nearest smaller-or-equal on the right
        while (!st.empty() && a[st.back()] > a[i]) st.pop_back();
        R[i] = st.empty() ? n + 1 : st.back();
        st.push_back(i);
    }

    long long answer = 0;
    for (int i = 1; i <= n; ++i) {
        long long owned = (long long)(i - L[i]) * (R[i] - i);  // subarrays whose rightmost minimum is a[i]
        answer = (answer + a[i] * owned) % MOD;                 // a[i] * owned <= 3e4 * 2.25e8: fits long long
    }
    cout << answer << '\n';
    return 0;
}
