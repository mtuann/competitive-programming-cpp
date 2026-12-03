// Problem: Subarray Sums II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1661
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/hash-tables-universal-perfect/subarraysums2/
// Variant kept for the measurement on the topic page: the SAME solution with the default std::hash<long long>
// (the identity in libstdc++) and no reserve. Run it on ./subarraysums2.gen 2 max (anti-hash shape 2) to see the attack.
// It is not part of the solution set (variants/ folder).
// Idea: a subarray (l, r] has sum x exactly when S[r] - S[l] = x, so for each prefix sum S[r] add the number of
//       earlier prefix sums equal to S[r] - x. The earlier prefix sums are counted in a hash map.
// Convention: prefix sums S[0] = 0, S[r] = a_1 + ... + a_r; the input is used as read.
// Complexity: O(n) expected time, O(n) memory. |S| <= 2e14 and the answer <= n(n+1)/2 = 2e10: long long.

#include <iostream>
#include <unordered_map>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long x;
    cin >> n >> x;

    unordered_map<long long, int> cnt;  // cnt[s] = how many earlier prefix sums equal s
    cnt[0] = 1;  // S[0] = 0: the empty prefix
    long long sum = 0, answer = 0;
    for (int i = 0; i < n; ++i) {
        long long a;
        cin >> a;
        sum += a;
        auto it = cnt.find(sum - x);  // find, not cnt[sum - x]: no empty entry is created
        if (it != cnt.end()) answer += it->second;
        ++cnt[sum];
    }
    cout << answer << '\n';
    return 0;
}
