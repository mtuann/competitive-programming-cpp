// Library Checker longest_increasing_subsequence: print the length K of a longest strictly increasing
// subsequence, then K 0-based indices i_0 < ... < i_{K-1} with A[i_0] < ... < A[i_{K-1}] (any optimal answer).
// Idea: the tails array (lower_bound) plus tail_at[k] = index of tails[k] and parent[i] = tail_at[k - 1]
// at the moment a[i] lands in slot k; walk the parents back from the last tail.
// Complexity: O(n log n) time, O(n) memory (n <= 5e5).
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
    vector<int> a(n);
    for (auto &x : a) cin >> x;

    vector<int> tails, tail_at, parent(n, -1);
    for (int i = 0; i < n; ++i) {
        int k = lower_bound(tails.begin(), tails.end(), a[i]) - tails.begin();
        if (k == (int)tails.size()) {
            tails.push_back(a[i]);
            tail_at.push_back(i);
        } else {
            tails[k] = a[i];
            tail_at[k] = i;
        }
        parent[i] = k > 0 ? tail_at[k - 1] : -1;
    }

    vector<int> seq;
    for (int i = tail_at.back(); i != -1; i = parent[i]) seq.push_back(i);
    reverse(seq.begin(), seq.end());

    cout << seq.size() << '\n';
    for (size_t k = 0; k < seq.size(); ++k) cout << seq[k] << (k + 1 < seq.size() ? ' ' : '\n');
    return 0;
}
