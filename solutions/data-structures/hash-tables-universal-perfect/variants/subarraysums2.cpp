// Problem: Subarray Sums II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1661
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/hash-tables-universal-perfect/subarraysums2/
// Idea: the same prefix-sum count as the main file, but the earlier prefix sums are counted in a std::map
//       (a balanced BST): O(log n) per operation instead of O(1) expected, and no hash function to attack.
// Convention: prefix sums S[0] = 0, S[r] = a_1 + ... + a_r; the input is used as read.
// Complexity: O(n log n) time, O(n) memory. |S| <= 2e14 and the answer <= n(n+1)/2 = 2e10: long long.

#include <iostream>
#include <map>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long x;
    cin >> n >> x;

    map<long long, int> cnt;  // cnt[s] = how many earlier prefix sums equal s
    cnt[0] = 1;               // S[0] = 0: the empty prefix
    long long sum = 0, answer = 0;
    for (int i = 0; i < n; ++i) {
        long long a;
        cin >> a;
        sum += a;
        auto it = cnt.find(sum - x);
        if (it != cnt.end()) answer += it->second;
        ++cnt[sum];
    }
    cout << answer << '\n';
    return 0;
}
