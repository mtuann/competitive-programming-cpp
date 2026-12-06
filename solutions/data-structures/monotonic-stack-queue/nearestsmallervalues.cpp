// Problem: Nearest Smaller Values
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1645
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/nearestsmallervalues/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/monotonic-stack-queue/
// Idea: keep an increasing stack of candidate indices; pop every value >= the
// current one, then the new top is the nearest strictly smaller index.
// Complexity: O(n) time (each index is pushed and popped once), O(n) memory.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> a(n + 1);  // a[1..n], a[0] unused
    for (int i = 1; i <= n; ++i) {
        cin >> a[i];
    }

    vector<int> st;
    st.reserve(n);

    for (int i = 1; i <= n; ++i) {
        while (!st.empty() && a[st.back()] >= a[i]) {
            st.pop_back();
        }
        int answer = st.empty() ? 0 : st.back();  // a 1-based position, 0 = none
        cout << answer << (i == n ? '\n' : ' ');
        st.push_back(i);
    }
    return 0;
}
