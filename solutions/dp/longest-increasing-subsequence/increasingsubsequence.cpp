// CSES 1145 Increasing Subsequence: the length of the longest strictly increasing subsequence.
// Idea: tails[k] = smallest value that ends an increasing subsequence of length k + 1. Each x replaces the
// first tail >= x (lower_bound), or is appended when every tail is < x. The answer is tails.size().
// Complexity: O(n log n) time, O(n) memory (n <= 2e5, x <= 1e9 fits in int).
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
        int x;
        cin >> x;
        auto it = lower_bound(tails.begin(), tails.end(), x);   // first tail >= x
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    cout << tails.size() << '\n';
    return 0;
}
