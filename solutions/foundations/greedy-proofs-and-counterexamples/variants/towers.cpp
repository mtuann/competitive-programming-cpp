// CSES 1073 Towers, variant: count the towers from the other side.
// A tower is a strictly decreasing sequence (bottom to top, in input order). Two cubes i < j with k_i <= k_j
// can never share a tower, so a longest non-decreasing subsequence needs that many towers; the greedy shows
// the bound is reached (Mirsky / Dilworth). So the answer is the length of a longest non-decreasing
// subsequence, computed with the "tails" array: tails[len - 1] = smallest possible last value of a
// non-decreasing subsequence of length len; each cube replaces the first tail strictly larger than it
// (upper_bound, because equal values may follow each other) or extends the array.
// Complexity: O(n log n) time, O(n) memory, a plain sorted vector instead of a multiset.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/longest-increasing-subsequence/
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> tails;
    for (int i = 0; i < n; ++i) {
        int k;
        cin >> k;
        auto it = upper_bound(tails.begin(), tails.end(), k);
        if (it == tails.end()) tails.push_back(k);
        else *it = k;
    }
    cout << tails.size() << '\n';
    return 0;
}
