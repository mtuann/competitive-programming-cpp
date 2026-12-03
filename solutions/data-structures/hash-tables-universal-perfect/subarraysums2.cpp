// Problem: Subarray Sums II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1661
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/hash-tables-universal-perfect/subarraysums2/
// Template: templates/foundations/splitmix-hash.cpp (SplitMixHash as the third argument of unordered_map).
// Idea: a subarray (l, r] has sum x exactly when S[r] - S[l] = x, so for each prefix sum S[r] add the number of
//       earlier prefix sums equal to S[r] - x. The earlier prefix sums are counted in a hash map.
// Convention: prefix sums S[0] = 0, S[r] = a_1 + ... + a_r; the input is used as read.
// Complexity: O(n) expected time, O(n) memory. |S| <= 2e14 and the answer <= n(n+1)/2 = 2e10: long long.

#include <chrono>
#include <cstdint>
#include <iostream>
#include <unordered_map>

using namespace std;

struct SplitMixHash {
    static uint64_t splitmix64(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t SEED = chrono::steady_clock::now().time_since_epoch().count();
        return splitmix64(x + SEED);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long x;
    cin >> n >> x;

    unordered_map<long long, int, SplitMixHash> cnt;  // cnt[s] = how many earlier prefix sums equal s
    cnt.reserve(n + 1);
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
